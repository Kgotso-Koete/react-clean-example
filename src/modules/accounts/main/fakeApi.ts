// The fake API's answers for the accounts module (plan 3, Step 7): the
// backend's two profile routes, GET and PATCH /api/v1/account/profile/,
// answered inside the browser while the app has no backend (plan 2,
// Decision 8). Test support, like every fake-API handler (AGENTS.md Clause
// 8.4): no test of its own, kept simple enough to trust. Listed in the
// module's declaration (./index.ts), so the registry adds it to the fake API.
//
// It copies the backend's answers (fastapi-clean-example,
// src/app/base/inbound/http/account/update_own_profile.py and
// src/app/base/core/queries/models/own_profile.py): a PATCH changes only the
// fields sent, null clears the description, a changed email needs the
// current password (403 "Invalid password." without the right one), a value
// the rules refuse answers 400, and a username, email or phone number another
// account has answers 409. Errors come as { "message": "..." }, as the
// backend's do.
//
// Two seeded profiles, one per fake login (src/main/mocks/handlers/user.ts):
// admin is tony-stark, with a description; user is peter-parker, without one,
// after the backend's own superhero seed data (its scripts/seed_db.py). The
// password a changed email asks for is the fake login's, ant.design.
// Remembered under fake-api:accounts.profiles in this browser
// (src/shared/mocks/memory.ts), so a change survives a reload.
import { api } from '@shared/mocks/api';
import { recall, remember } from '@shared/mocks/memory';
import { HttpResponse } from 'msw';
import { descriptionProblem } from '../domain/Description';
import { emailProblem, normalizeEmail } from '../domain/Email';
import { passwordProblem } from '../domain/Password';
import { usernameProblem } from '../domain/Username';

// A profile as the backend sends it (its own field names).
export type ProfileJson = {
  id: string;
  username: string;
  email: string;
  phone_number: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  description: string | null;
  images: unknown[];
};

const PROFILES = 'accounts.profiles';
const PASSWORD = 'ant.design';

// The seeded profiles, by fake login. Fixed ids, so a check can name them.
export function seededProfiles(): Record<string, ProfileJson> {
  return {
    admin: {
      id: 'b0000000-0000-0000-0000-000000000001',
      username: 'tony-stark',
      email: 'tony@example.com',
      phone_number: '0821000001',
      role: 'super_admin',
      is_active: true,
      created_at: '2026-12-01T09:00:00Z',
      updated_at: '2026-12-01T09:00:00Z',
      description: 'Genius, billionaire, philanthropist.',
      images: [],
    },
    user: {
      id: 'b0000000-0000-0000-0000-000000000002',
      username: 'peter-parker',
      email: 'peter@example.com',
      phone_number: '0821000002',
      role: 'user',
      is_active: true,
      created_at: '2026-12-02T09:00:00Z',
      updated_at: '2026-12-02T09:00:00Z',
      description: null,
      images: [],
    },
  };
}

const profiles = () => recall(PROFILES, seededProfiles);
// Who is logged in, as the fake login remembers it: 'admin', 'user', or ''.
const loggedIn = () => recall<string>('access', () => '');

// Each account's password, apart from its profile (a profile never carries
// one), by the same key as the profile; the seeded two use the fake login's
// ant.design (plan 4, Step 4).
const PASSWORDS = 'accounts.passwords';
const passwords = () =>
  recall<Record<string, string>>(PASSWORDS, () => ({
    admin: PASSWORD,
    user: PASSWORD,
  }));

type SignUpBody = {
  username: string;
  email: string;
  phone_number: string;
  password: string;
};

// The backend's messages for a password the rules refuse.
const PASSWORD_TEXT =
  'Password must be 12 to 128 characters, with a letter, a digit and a special character.';

// The backend's messages for a refused value (its value objects' own).
const BACKEND_TEXT: Record<string, string> = {
  'accounts.username.length': 'Username must be between 5 and 20 characters.',
  'accounts.username.characters':
    'Username can only contain letters (A-Z, a-z), digits (0-9), dots (.), hyphens (-), and underscores (_).',
  'accounts.username.start':
    'Username must start with a letter (A-Z, a-z) or a digit (0-9).',
  'accounts.username.end':
    'Username must end with a letter (A-Z, a-z) or a digit (0-9).',
  'accounts.username.consecutive':
    'Username cannot contain consecutive special characters like .., --, or __.',
  'accounts.email.length': 'Email must be between 1 and 254 characters.',
  'accounts.email.format':
    "Email must be a valid email address, e.g. 'name@example.com'.",
  'accounts.description.length':
    'Description must be between 1 and 1000 characters.',
  'accounts.description.blank':
    'Description must be between 1 and 1000 characters.',
};

// A South African mobile number, as the stories give it: ten digits
// starting with 0, or eleven starting with 27. The backend's own rule is
// fuller; this is enough to show its 400 at the field.
const PHONE = /^(0\d{9}|27\d{9})$/;

const refuse = (status: number, message: string) =>
  HttpResponse.json({ message }, { status });

type PatchBody = {
  username?: string;
  email?: string;
  phone_number?: string;
  description?: string | null;
  current_password?: string | null;
};

export const accountsFakeApi = [
  // Signing up (plan 4, Step 4): creates the account, under its username,
  // and starts no session. Refused while logged in (403), for a value the
  // rules refuse (400), or for a username, email or phone number another
  // account has (409).
  api.post('/api/v1/account/signup/', async ({ request }) => {
    if (loggedIn()) {
      return refuse(
        403,
        'You are already authenticated. Consider logging out.',
      );
    }
    const body = (await request.json()) as SignUpBody;
    const email = normalizeEmail(body.email);
    const usernameRule = usernameProblem(body.username);
    if (usernameRule) return refuse(400, BACKEND_TEXT[usernameRule]);
    const emailRule = emailProblem(email);
    if (emailRule) return refuse(400, BACKEND_TEXT[emailRule]);
    if (!PHONE.test(body.phone_number)) {
      return refuse(
        400,
        'PhoneNumber must be a valid South African mobile number.',
      );
    }
    if (passwordProblem(body.password)) return refuse(400, PASSWORD_TEXT);

    const all = Object.values(profiles());
    if (all.some((other) => other.username === body.username)) {
      return refuse(409, 'Username already exists.');
    }
    if (all.some((other) => other.email === email)) {
      return refuse(409, 'Email already exists.');
    }
    if (all.some((other) => other.phone_number === body.phone_number)) {
      return refuse(409, 'Phone number already exists.');
    }

    const now = new Date().toISOString();
    const created: ProfileJson = {
      id: crypto.randomUUID(),
      username: body.username,
      email,
      phone_number: body.phone_number,
      role: 'user',
      is_active: true,
      created_at: now,
      updated_at: now,
      description: null,
      images: [],
    };
    remember(PROFILES, { ...profiles(), [body.username]: created });
    remember(PASSWORDS, { ...passwords(), [body.username]: body.password });
    const { description: _, images: __, ...user } = created;
    return HttpResponse.json(user);
  }),

  // Logging in (plan 4, Step 5): `identifier` is the username, or the email in
  // any case; an unknown account and a wrong password get the same 401. It
  // remembers who is logged in where upstream's fake login does ('access'),
  // so either page logs the same person in, and answers with a fresh CSRF
  // token, as the backend does.
  api.post('/api/v1/account/login/', async ({ request }) => {
    if (loggedIn()) {
      return refuse(
        403,
        'You are already authenticated. Consider logging out.',
      );
    }
    const { identifier, password } = (await request.json()) as {
      identifier: string;
      password: string;
    };
    const lowered = identifier.toLowerCase();
    const found = Object.entries(profiles()).find(
      ([, profile]) =>
        profile.username === identifier || profile.email === lowered,
    );
    if (!found || passwords()[found[0]] !== password) {
      return refuse(401, 'Invalid username or password.');
    }
    remember('access', found[0]);
    const { description: _, images: __, ...user } = found[1];
    return HttpResponse.json(user, {
      headers: { 'X-CSRF-Token': 'fake-csrf-token-after-login' },
    });
  }),

  // Changing the password (plan 4, Step 7): 204, and every session ends
  // (here, the one); 403 for a wrong current password; 400 for a new one
  // equal to the current one, or one the rules refuse.
  api.put('/api/v1/account/password/', async ({ request }) => {
    const me = loggedIn();
    if (!me) return refuse(401, 'Not authenticated.');
    const body = (await request.json()) as {
      current_password: string;
      new_password: string;
    };
    if (passwords()[me] !== body.current_password) {
      return refuse(403, 'Invalid password.');
    }
    if (body.new_password === body.current_password) {
      return refuse(400, 'New password must differ from current password.');
    }
    if (passwordProblem(body.new_password)) return refuse(400, PASSWORD_TEXT);
    remember(PASSWORDS, { ...passwords(), [me]: body.new_password });
    remember('access', '');
    return new HttpResponse(null, { status: 204 });
  }),

  // Logging out: 204, nobody logged in any more.
  api.delete('/api/v1/account/logout/', () => {
    if (!loggedIn()) return refuse(401, 'Not authenticated.');
    remember('access', '');
    return new HttpResponse(null, {
      status: 204,
      headers: { 'X-CSRF-Token': 'fake-csrf-token-after-logout' },
    });
  }),

  api.get('/api/v1/account/profile/', () => {
    const mine = profiles()[loggedIn()];
    if (!mine) return refuse(401, 'Authentication required.');
    return HttpResponse.json(mine);
  }),

  api.patch('/api/v1/account/profile/', async ({ request }) => {
    const all = profiles();
    const me = loggedIn();
    const mine = all[me];
    if (!mine) return refuse(401, 'Authentication required.');
    const body = (await request.json()) as PatchBody;
    const others = Object.entries(all)
      .filter(([login]) => login !== me)
      .map(([, profile]) => profile);
    const changed = { ...mine };

    if (body.username !== undefined) {
      const problem = usernameProblem(body.username);
      if (problem) return refuse(400, BACKEND_TEXT[problem]);
      if (others.some((other) => other.username === body.username)) {
        return refuse(409, 'Username already exists.');
      }
      changed.username = body.username;
    }
    if (body.email !== undefined) {
      const email = normalizeEmail(body.email);
      const problem = emailProblem(email);
      if (problem) return refuse(400, BACKEND_TEXT[problem]);
      if (email !== mine.email && body.current_password !== PASSWORD) {
        return refuse(403, 'Invalid password.');
      }
      if (others.some((other) => other.email === email)) {
        return refuse(409, 'Email already exists.');
      }
      changed.email = email;
    }
    if (body.phone_number !== undefined) {
      if (!PHONE.test(body.phone_number)) {
        return refuse(
          400,
          'PhoneNumber must be a valid South African mobile number.',
        );
      }
      if (others.some((other) => other.phone_number === body.phone_number)) {
        return refuse(409, 'Phone number already exists.');
      }
      changed.phone_number = body.phone_number;
    }
    if (body.description !== undefined) {
      if (body.description !== null) {
        const problem = descriptionProblem(body.description);
        if (problem) return refuse(400, BACKEND_TEXT[problem]);
      }
      changed.description = body.description;
    }

    changed.updated_at = new Date().toISOString();
    remember(PROFILES, { ...all, [me]: changed });
    return HttpResponse.json(changed);
  }),
];
