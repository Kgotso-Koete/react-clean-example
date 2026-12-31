// The organizations module's part of the fake API (plan 6; P6-AD7): the
// backend's organization routes, in its shape, so the screens can be tried
// with no backend. Support material, not tested itself (AGENTS.md Clause 8.4).
//
// Its organizations, memberships and invitations are the backend's seed
// (modules/organizations/main/seed.py, plan 6's Research), with its fixed
// ids, plus a fake-only organization, the Justice League, which has invited
// peter-parker, so accepting can be tried. The fake login `admin` is
// tony-stark, `user` peter-parker.
//
// Who may do what follows the backend: no accepted membership, 404 (the
// organization looks as if it doesn't exist); too low a role, 403; the last
// accepted owner can't be removed, demoted or leave, 409.
import { api } from '@shared/mocks/api';
import { recall, remember } from '@shared/mocks/memory';
import { HttpResponse } from 'msw';
import { actsOn, allows, rolesGivenBy } from '../domain/organizationRoles';

type OrganizationRow = {
  id: string;
  name: string;
  description: string;
  created_at: string;
};
type MembershipRow = {
  membership_id: string;
  organization_id: string;
  username: string;
  role: string;
  accepted_at: string | null;
  expires_at: string | null;
  created_at: string;
  invited_by_username: string | null;
};

const ORGS = 'organizations.list';
const MEMBERS = 'organizations.memberships';
const DAY = 24 * 60 * 60 * 1000;
const two = (n: number) => String(n).padStart(2, '0');
const org = (n: number) => `a0000000-0000-4000-8000-0000000000${two(n)}`;
const iso = (ms: number) => new Date(ms).toISOString();

export function seededOrganizations(): OrganizationRow[] {
  return [
    [1, 'Avengers', "Earth's mightiest heroes."],
    [2, 'X-Men', 'A school for the gifted.'],
    [3, 'Defenders', 'Street-level heroes of the city.'],
    [4, 'Daily Bugle', 'The city news, every morning.'],
    [5, 'Justice League', 'Heroes from another universe.'],
  ].map(([n, name, description]) => ({
    id: org(n as number),
    name: name as string,
    description: description as string,
    created_at: `2026-11-0${n}T09:00:00Z`,
  }));
}

export function seededMemberships(): MembershipRow[] {
  const now = Date.now();
  // [membership id, organization, username, role, state]
  // The backend's fixed ids: c0000000-…-0000000000NN for a membership,
  // b0000000-…-0000000000NN for an invitation.
  const c = (n: number) => `c0000000-0000-4000-8000-0000000000${two(n)}`;
  const b = (n: number) => `b0000000-0000-4000-8000-0000000000${two(n)}`;
  const rows: Array<[string, number, string, string, string]> = [
    [c(1), 1, 'tony-stark', 'owner', 'in'],
    [c(11), 1, 'natasha-romanoff', 'admin', 'in'],
    [c(12), 1, 'peter-parker', 'member', 'in'],
    [b(1), 1, 'bruce-wayne', 'member', 'pending'],
    [b(2), 1, 'diana-prince', 'member', 'expired'],
    [c(2), 2, 'charles-xavier', 'owner', 'in'],
    [c(21), 2, 'jean-grey', 'admin', 'in'],
    [c(22), 2, 'ororo-munroe', 'member', 'in'],
    [c(23), 2, 'peter-parker', 'member', 'in'],
    [b(3), 2, 'matt-murdock', 'member', 'pending'],
    [c(3), 3, 'jessica-jones', 'owner', 'in'],
    [c(31), 3, 'luke-cage', 'admin', 'in'],
    [c(32), 3, 'danny-rand', 'member', 'in'],
    [c(33), 3, 'peter-parker', 'member', 'in'],
    [c(4), 4, 'peter-parker', 'owner', 'in'],
    [c(5), 5, 'diana-prince', 'owner', 'in'],
    [b(4), 5, 'peter-parker', 'admin', 'pending'],
  ];
  const owners = [
    'tony-stark',
    'charles-xavier',
    'jessica-jones',
    'peter-parker',
    'diana-prince',
  ];
  return rows.map(([id, n, username, role, state], index) => ({
    membership_id: id,
    organization_id: org(n),
    username,
    role,
    accepted_at: state === 'in' ? iso(now - (40 - index) * DAY) : null,
    expires_at:
      state === 'pending'
        ? iso(now + 7 * DAY)
        : state === 'expired'
          ? iso(now - 3 * DAY)
          : null,
    created_at: iso(now - (state === 'expired' ? 10 : 40 - index) * DAY),
    invited_by_username: state === 'in' ? null : owners[n - 1],
  }));
}

const orgs = () => recall(ORGS, seededOrganizations);
const memberships = () => recall(MEMBERS, seededMemberships);
const keepMemberships = (rows: MembershipRow[]) => remember(MEMBERS, rows);

const LOGINS: Record<string, string> = {
  admin: 'tony-stark',
  user: 'peter-parker',
};
const me = () => LOGINS[recall<string>('access', () => '')];

const refuse = (status: number, message: string) =>
  HttpResponse.json({ code: `HTTP_${status}`, message }, { status });
const NOT_FOUND = () => refuse(404, 'Organization not found.');
const NOT_AUTHORIZED = () => refuse(403, 'Not authorized.');

const accepted = (row: MembershipRow) => row.accepted_at !== null;
const pending = (row: MembershipRow) =>
  !accepted(row) && Date.parse(row.expires_at ?? '') > Date.now();
const acceptedIn = (organizationId: string) =>
  memberships().filter(
    (row) => row.organization_id === organizationId && accepted(row),
  );
// My accepted membership in an organization, or undefined (then: 404).
const mineIn = (organizationId: string) =>
  acceptedIn(organizationId).find((row) => row.username === me());

function page<T>(rows: T[], url: string, key: string, field: string) {
  const query = new URL(url).searchParams;
  const limit = Number(query.get('limit') ?? 20);
  const offset = Number(query.get('offset') ?? 0);
  const by = (query.get('sorting_field') ?? field) as keyof T;
  const sign = query.get('sorting_order') === 'asc' ? 1 : -1;
  const sorted = [...rows].sort(
    (a, b) => sign * String(a[by]).localeCompare(String(b[by])),
  );
  return {
    [key]: sorted.slice(offset, offset + limit),
    total: sorted.length,
    limit,
    offset,
  };
}

// Whether removing or demoting `row` would leave no accepted owner.
const lastOwner = (row: MembershipRow) =>
  accepted(row) &&
  row.role === 'owner' &&
  acceptedIn(row.organization_id).filter((r) => r.role === 'owner').length ===
    1;

type Params = { id: string; membershipId: string };

export const organizationsFakeApi = [
  // My invitations: pending and unexpired only. Before `/:id/`, so it isn't
  // read as an organization's id.
  api.get('/api/v1/organizations/invitations/', ({ request }) => {
    if (!me()) return refuse(401, 'Not authenticated.');
    const mine = memberships()
      .filter((row) => row.username === me() && pending(row))
      .map((row) => {
        const o = orgs().find((x) => x.id === row.organization_id);
        return {
          membership_id: row.membership_id,
          organization_id: row.organization_id,
          organization_name: o?.name,
          organization_description: o?.description,
          role: row.role,
          invited_by_username: row.invited_by_username,
          created_at: row.created_at,
          expires_at: row.expires_at,
        };
      });
    return HttpResponse.json(
      page(mine, request.url, 'invitations', 'created_at'),
    );
  }),

  // My organizations, each with my role and its accepted members' count.
  api.get('/api/v1/organizations/', ({ request }) => {
    if (!me()) return refuse(401, 'Not authenticated.');
    const mine = orgs().flatMap((o) => {
      const membership = mineIn(o.id);
      return membership
        ? [
            {
              ...o,
              role: membership.role,
              member_count: acceptedIn(o.id).length,
              images: [],
            },
          ]
        : [];
    });
    return HttpResponse.json(
      page(mine, request.url, 'organizations', 'created_at'),
    );
  }),

  // Creating one, with me as its accepted owner.
  api.post('/api/v1/organizations/', async ({ request }) => {
    if (!me()) return refuse(401, 'Not authenticated.');
    const body = (await request.json()) as {
      name: string;
      description: string;
    };
    const now = new Date().toISOString();
    const created = { id: crypto.randomUUID(), ...body, created_at: now };
    remember(ORGS, [...orgs(), created]);
    keepMemberships([
      ...memberships(),
      {
        membership_id: crypto.randomUUID(),
        organization_id: created.id,
        username: me(),
        role: 'owner',
        accepted_at: now,
        expires_at: null,
        created_at: now,
        invited_by_username: null,
      },
    ]);
    return HttpResponse.json({ ...created, images: [] }, { status: 201 });
  }),

  // Renaming, or a new description: an admin's.
  api.patch<Params>(
    '/api/v1/organizations/:id/',
    async ({ params, request }) => {
      const mine = mineIn(params.id);
      if (!mine) return NOT_FOUND();
      if (!allows(mine.role, 'edit')) return NOT_AUTHORIZED();
      const body = (await request.json()) as Partial<OrganizationRow>;
      // A missing or empty field stays as it was, as the backend does.
      const changed = orgs().map((o) =>
        o.id === params.id
          ? {
              ...o,
              name: body.name || o.name,
              description: body.description || o.description,
            }
          : o,
      );
      remember(ORGS, changed);
      return HttpResponse.json({
        ...changed.find((o) => o.id === params.id),
        images: [],
      });
    },
  ),

  // Deleting, with every membership and invitation: an owner's.
  api.delete<Params>('/api/v1/organizations/:id/', ({ params }) => {
    const mine = mineIn(params.id);
    if (!mine) return NOT_FOUND();
    if (!allows(mine.role, 'delete')) return NOT_AUTHORIZED();
    remember(
      ORGS,
      orgs().filter((o) => o.id !== params.id),
    );
    keepMemberships(
      memberships().filter((row) => row.organization_id !== params.id),
    );
    return new HttpResponse(null, { status: 204 });
  }),

  // The members, invitations included; usernames and roles only.
  api.get<Params>(
    '/api/v1/organizations/:id/members/',
    ({ params, request }) => {
      if (!mineIn(params.id)) return NOT_FOUND();
      const rows = memberships()
        .filter((row) => row.organization_id === params.id)
        .map(({ organization_id, invited_by_username, ...row }) => row);
      return HttpResponse.json({
        ...page(rows, request.url, 'members', 'created_at'),
        member_count: acceptedIn(params.id).length,
      });
    },
  ),

  // Inviting by username, an admin's; "owner" an owner's to offer.
  api.post<Params>(
    '/api/v1/organizations/:id/members/',
    async ({ params, request }) => {
      const mine = mineIn(params.id);
      if (!mine) return NOT_FOUND();
      const body = (await request.json()) as {
        username: string;
        role?: string;
      };
      const role = body.role ?? 'member';
      if (!rolesGivenBy(mine.role).includes(role as never)) {
        return role === 'owner' && allows(mine.role, 'invite')
          ? refuse(403, 'Only an owner can grant the owner role.')
          : NOT_AUTHORIZED();
      }
      const KNOWN =
        /^(tony-stark|peter-parker|natasha-romanoff|bruce-wayne|diana-prince|charles-xavier|jean-grey|ororo-munroe|matt-murdock|jessica-jones|luke-cage|danny-rand|wade-wilson|miles-morales|john-stewart)$/;
      if (!KNOWN.test(body.username)) {
        return refuse(404, 'No active user with that username.');
      }
      const existing = memberships().find(
        (row) =>
          row.organization_id === params.id && row.username === body.username,
      );
      if (existing && (accepted(existing) || pending(existing))) {
        return refuse(
          409,
          'This user is already a member or has a pending invitation.',
        );
      }
      const now = Date.now();
      const invitation: MembershipRow = {
        membership_id: existing?.membership_id ?? crypto.randomUUID(),
        organization_id: params.id,
        username: body.username,
        role,
        accepted_at: null,
        expires_at: iso(now + 7 * DAY),
        created_at: iso(now),
        invited_by_username: me(),
      };
      keepMemberships([
        ...memberships().filter(
          (row) => row.membership_id !== invitation.membership_id,
        ),
        invitation,
      ]);
      return HttpResponse.json(
        {
          membership_id: invitation.membership_id,
          expires_at: invitation.expires_at,
        },
        { status: 201 },
      );
    },
  ),

  // Changing a role: an admin's; an owner's row, or "owner", an owner's.
  api.patch<Params>(
    '/api/v1/organizations/:id/members/:membershipId/',
    async ({ params, request }) => {
      const mine = mineIn(params.id);
      if (!mine) return NOT_FOUND();
      const row = memberships().find(
        (r) =>
          r.membership_id === params.membershipId &&
          r.organization_id === params.id,
      );
      if (!row) return refuse(404, 'Membership not found.');
      const { role } = (await request.json()) as { role: string };
      if (
        !actsOn(mine.role, row.role) ||
        !rolesGivenBy(mine.role).includes(role as never)
      ) {
        return NOT_AUTHORIZED();
      }
      if (role !== 'owner' && lastOwner(row)) {
        return refuse(
          409,
          "The organization's last owner cannot be removed or demoted.",
        );
      }
      keepMemberships(
        memberships().map((r) =>
          r.membership_id === row.membership_id ? { ...r, role } : r,
        ),
      );
      return new HttpResponse(null, { status: 204 });
    },
  ),

  // Removing a member, cancelling an invitation, or leaving (my own row).
  api.delete<Params>(
    '/api/v1/organizations/:id/members/:membershipId/',
    ({ params }) => {
      const mine = mineIn(params.id);
      if (!mine) return NOT_FOUND();
      const row = memberships().find(
        (r) =>
          r.membership_id === params.membershipId &&
          r.organization_id === params.id,
      );
      if (!row) return refuse(404, 'Membership not found.');
      const leaving = row.membership_id === mine.membership_id;
      if (!leaving && !actsOn(mine.role, row.role)) return NOT_AUTHORIZED();
      if (lastOwner(row)) {
        return refuse(
          409,
          "The organization's last owner cannot be removed or demoted.",
        );
      }
      keepMemberships(
        memberships().filter((r) => r.membership_id !== row.membership_id),
      );
      return new HttpResponse(null, { status: 204 });
    },
  ),

  // Accepting my invitation: 410 once it has expired.
  api.post<Params>(
    '/api/v1/organizations/:id/members/:membershipId/accept/',
    ({ params }) => {
      const row = memberships().find(
        (r) => r.membership_id === params.membershipId && r.username === me(),
      );
      if (!row) return refuse(404, 'Membership not found.');
      if (!accepted(row) && !pending(row)) {
        return refuse(410, 'This invitation has expired.');
      }
      keepMemberships(
        memberships().map((r) =>
          r.membership_id === row.membership_id && !accepted(r)
            ? { ...r, accepted_at: new Date().toISOString(), expires_at: null }
            : r,
        ),
      );
      return new HttpResponse(null, { status: 204 });
    },
  ),

  // Declining my invitation, expired or not.
  api.post<Params>(
    '/api/v1/organizations/:id/members/:membershipId/decline/',
    ({ params }) => {
      const row = memberships().find(
        (r) =>
          r.membership_id === params.membershipId &&
          r.username === me() &&
          !accepted(r),
      );
      if (!row) return refuse(404, 'Membership not found.');
      keepMemberships(
        memberships().filter((r) => r.membership_id !== row.membership_id),
      );
      return new HttpResponse(null, { status: 204 });
    },
  ),
];
