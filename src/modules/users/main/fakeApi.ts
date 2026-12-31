// The users module's part of the fake API (plan 5; P5-AD6): the backend's
// user-management routes, in its shape, so the screens can be tried with no
// backend. Support material, not tested itself (AGENTS.md Clause 8.4).
//
// Its accounts are the backend's seed people (scripts/seed_db.py, plan 5's
// Research), with its fixed ids, plus a switched-off account (scott-summers),
// so every state can be tried. tony-stark is the super admin the fake login
// `admin` is, as the accounts module's fake API has him (P4-AD7); the fake
// login `user` is peter-parker. This list isn't joined to the accounts
// module's memory of profiles (P5-AD6).
//
// Who may do what follows the backend: only a platform admin may list; each
// change needs the caller's role to manage the account's (the platform roles,
// src/shared/auth/platformRoles.ts); granting or taking admin rights is a
// super admin's. Otherwise 403 "Not authorized.", as the backend answers.
import { canManage, isPlatformAdmin } from '@shared/auth/platformRoles';
import { api } from '@shared/mocks/api';
import { recall, remember } from '@shared/mocks/memory';
import { HttpResponse } from 'msw';

type UserJson = {
  id: string;
  username: string;
  email: string;
  phone_number: string;
  role: string;
  is_active: boolean;
  description: string | null;
  created_at: string;
  updated_at: string;
};

const PEOPLE = 'users.people';

// [number, username, role, active, description]
const SEED: Array<[number, string, string, boolean, string | null]> = [
  [1, 'ororo-munroe', 'super_admin', true, null],
  [2, 'miles-morales', 'admin', true, null],
  [3, 'jean-grey', 'admin', true, null],
  [4, 'john-stewart', 'admin', true, null],
  [5, 'matt-murdock', 'user', true, null],
  [6, 'wade-wilson', 'user', true, null],
  [7, 'charles-xavier', 'user', true, null],
  [8, 'jessica-jones', 'user', true, null],
  [9, 'luke-cage', 'user', true, null],
  [10, 'danny-rand', 'user', true, null],
  [11, 'peter-parker', 'user', true, null],
  [
    12,
    'tony-stark',
    'super_admin',
    true,
    'Genius, billionaire, philanthropist.',
  ],
  [13, 'natasha-romanoff', 'user', true, 'Former spy.'],
  [14, 'diana-prince', 'user', true, null],
  [15, 'bruce-wayne', 'user', true, null],
  [16, 'scott-summers', 'user', false, null],
];

const two = (n: number) => String(n).padStart(2, '0');

export function seededPeople(): UserJson[] {
  return SEED.map(([n, username, role, active, description]) => ({
    id: `e0000000-0000-4000-8000-0000000000${two(n)}`,
    username,
    email: `${username.split('-')[0]}@example.com`,
    phone_number: `08210001${two(n)}`,
    role,
    is_active: active,
    description,
    created_at: `2026-11-${two(n)}T09:00:00Z`,
    updated_at: `2026-12-${two(n)}T09:00:00Z`,
  }));
}

const people = () => recall(PEOPLE, seededPeople);
const keep = (list: UserJson[]) => remember(PEOPLE, list);

// The caller, by the fake login: `admin` is tony-stark, `user` peter-parker.
const LOGINS: Record<string, string> = {
  admin: 'tony-stark',
  user: 'peter-parker',
};
function caller(): UserJson | undefined {
  const login = recall<string>('access', () => '');
  return people().find((person) => person.username === LOGINS[login]);
}

const refuse = (status: number, message: string) =>
  HttpResponse.json({ code: `HTTP_${status}`, message }, { status });
const NOT_AUTHORIZED = () => refuse(403, 'Not authorized.');

// The account at `id`, if the caller's role manages its role; otherwise the
// backend's answer: 401, 404 or 403.
function managed(id: string): UserJson | HttpResponse<any> {
  const me = caller();
  if (!me) return refuse(401, 'Not authenticated.');
  if (!isPlatformAdmin(me.role)) return NOT_AUTHORIZED();
  const target = people().find((person) => person.id === id);
  if (!target) return refuse(404, 'User not found.');
  if (!canManage(me.role, target.role)) return NOT_AUTHORIZED();
  return target;
}

function change(id: string, update: Partial<UserJson>): UserJson {
  const updated = {
    ...(people().find((person) => person.id === id) as UserJson),
    ...update,
    updated_at: new Date().toISOString(),
  };
  keep(people().map((person) => (person.id === id ? updated : person)));
  return updated;
}

// A username, email or phone number another account has: the backend's 409.
function taken(fields: Partial<UserJson>, exceptId?: string) {
  const others = people().filter((person) => person.id !== exceptId);
  if (fields.username && others.some((o) => o.username === fields.username)) {
    return refuse(409, 'Username already exists.');
  }
  if (fields.email && others.some((o) => o.email === fields.email)) {
    return refuse(409, 'Email already exists.');
  }
  if (
    fields.phone_number &&
    others.some((o) => o.phone_number === fields.phone_number)
  ) {
    return refuse(409, 'Phone number already exists.');
  }
  return undefined;
}

type Params = { id: string };

export const usersFakeApi = [
  // One page of accounts, sorted as asked.
  api.get('/api/v1/users/', ({ request }) => {
    const me = caller();
    if (!me) return refuse(401, 'Not authenticated.');
    if (!isPlatformAdmin(me.role)) return NOT_AUTHORIZED();
    const query = new URL(request.url).searchParams;
    const limit = Number(query.get('limit') ?? 20);
    const offset = Number(query.get('offset') ?? 0);
    const field = (query.get('sorting_field') ??
      'updated_at') as keyof UserJson;
    const sign = query.get('sorting_order') === 'asc' ? 1 : -1;
    const sorted = [...people()].sort(
      (a, b) => sign * String(a[field]).localeCompare(String(b[field])),
    );
    return HttpResponse.json({
      users: sorted.slice(offset, offset + limit),
      total: sorted.length,
      limit,
      offset,
    });
  }),

  // Creating an account: 201 with its id; only a super admin may make an admin.
  api.post('/api/v1/users/', async ({ request }) => {
    const me = caller();
    if (!me) return refuse(401, 'Not authenticated.');
    const body = (await request.json()) as UserJson & { password: string };
    if (!canManage(me.role, body.role)) return NOT_AUTHORIZED();
    const clash = taken(body);
    if (clash) return clash;
    const now = new Date().toISOString();
    const created: UserJson = {
      id: crypto.randomUUID(),
      username: body.username,
      email: body.email,
      phone_number: body.phone_number,
      role: body.role,
      is_active: true,
      description: null,
      created_at: now,
      updated_at: now,
    };
    keep([...people(), created]);
    return HttpResponse.json(
      { id: created.id, created_at: now },
      { status: 201 },
    );
  }),

  // Correcting an account: only the fields sent; null clears the description.
  api.patch<Params>(
    '/api/v1/users/:id/profile/',
    async ({ params, request }) => {
      const target = managed(params.id);
      if (target instanceof Response) return target;
      const body = (await request.json()) as Partial<UserJson>;
      const clash = taken(body, target.id);
      if (clash) return clash;
      return HttpResponse.json(change(target.id, body));
    },
  ),

  // Setting a password: 204 (the fake keeps no passwords for these accounts).
  api.put<Params>('/api/v1/users/:id/password/', ({ params }) => {
    const target = managed(params.id);
    if (target instanceof Response) return target;
    return new HttpResponse(null, { status: 204 });
  }),

  // Switching an account on and off: 204.
  api.put<Params>('/api/v1/users/:id/activation/', ({ params }) => {
    const target = managed(params.id);
    if (target instanceof Response) return target;
    change(target.id, { is_active: true });
    return new HttpResponse(null, { status: 204 });
  }),
  api.delete<Params>('/api/v1/users/:id/activation/', ({ params }) => {
    const target = managed(params.id);
    if (target instanceof Response) return target;
    change(target.id, { is_active: false });
    return new HttpResponse(null, { status: 204 });
  }),

  // Admin rights, a super admin's to give and take: 204.
  api.put<Params>('/api/v1/users/:id/roles/admin/', ({ params }) => {
    if (caller()?.role !== 'super_admin') return NOT_AUTHORIZED();
    const target = managed(params.id);
    if (target instanceof Response) return target;
    change(target.id, { role: 'admin' });
    return new HttpResponse(null, { status: 204 });
  }),
  api.delete<Params>('/api/v1/users/:id/roles/admin/', ({ params }) => {
    if (caller()?.role !== 'super_admin') return NOT_AUTHORIZED();
    const target = managed(params.id);
    if (target instanceof Response) return target;
    change(target.id, { role: 'user' });
    return new HttpResponse(null, { status: 204 });
  }),
];
