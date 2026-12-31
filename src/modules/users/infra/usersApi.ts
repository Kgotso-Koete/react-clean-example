// The users adapter (plan 5): the UsersGateway port over the backend's
// user-management routes (GET /api/v1/users/ and the rest, read in its code
// on 2026-12-31, plan 5's Research), through the one API client, which adds
// the CSRF token to every write. It turns the backend's names into ours
// (phone_number → phoneNumber, is_active → active).
import { readableError } from '@shared/errors';
import { request } from '@shared/request';
import type { ManagedUser, UserSort } from '../domain/ManagedUser';
import { Refused } from '../use-cases/Refused';
import type { UserChanges, UsersGateway } from '../use-cases/UsersGateway';

const USERS = '/api/v1/users/';

// An account as the backend sends it.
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

const toUser = (json: UserJson): ManagedUser => ({
  id: json.id,
  username: json.username,
  email: json.email,
  phoneNumber: json.phone_number,
  role: json.role,
  active: json.is_active,
  description: json.description,
  createdAt: json.created_at,
  updatedAt: json.updated_at,
});

// Our sort names, in the backend's (`sorting_field`).
const SORTING_FIELD: Record<UserSort, string> = {
  username: 'username',
  role: 'role',
  active: 'is_active',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
};

// Any refusal, as the use cases expect it: a vanished account (404) and one
// my role doesn't manage (403) by our own words; anything else as the shared
// reader gives it, a field's own message where the backend names one.
function refusal(error: unknown): Refused {
  const status = (error as { response?: { status?: number } })?.response
    ?.status;
  if (status === 404) return new Refused({}, 'users.gone');
  if (status === 403) return new Refused({}, 'users.notAllowed');
  const readable = readableError(error);
  return new Refused(readable.fields, readable.message);
}

// A write, its refusal turned into Refused.
async function write<T>(
  url: string,
  method: string,
  data?: object,
): Promise<T> {
  try {
    return await request<T>(url, { method, data, skipErrorHandler: true });
  } catch (error) {
    throw refusal(error);
  }
}

// Our names for the details, in the backend's.
function toJson(changes: UserChanges) {
  const { phoneNumber, ...rest } = changes;
  return phoneNumber === undefined
    ? rest
    : { ...rest, phone_number: phoneNumber };
}

export const usersApi: UsersGateway = {
  // POST /api/v1/users/: 201.
  async create({ phoneNumber, ...account }) {
    await write(USERS, 'POST', { ...account, phone_number: phoneNumber });
  },

  // PATCH /api/v1/users/{id}/profile/: 200, the account as it now is.
  async update(id, changes) {
    return toUser(
      await write<UserJson>(`${USERS}${id}/profile/`, 'PATCH', toJson(changes)),
    );
  },

  // PUT /api/v1/users/{id}/password/: 204; the account's sessions end.
  async setPassword(id, password) {
    await write(`${USERS}${id}/password/`, 'PUT', { password });
  },

  // PUT (on) or DELETE (off) /api/v1/users/{id}/activation/: 204.
  async setActive(id, active) {
    await write(`${USERS}${id}/activation/`, active ? 'PUT' : 'DELETE');
  },

  // PUT (give) or DELETE (take) /api/v1/users/{id}/roles/admin/: 204.
  async setAdmin(id, admin) {
    await write(`${USERS}${id}/roles/admin/`, admin ? 'PUT' : 'DELETE');
  },

  async list({ limit, offset, sortBy, order }) {
    const page = await request<{ users: UserJson[]; total: number }>(USERS, {
      params: {
        limit,
        offset,
        sorting_field: SORTING_FIELD[sortBy],
        sorting_order: order,
      },
      skipErrorHandler: true,
    });
    return { users: page.users.map(toUser), total: page.total };
  },

  // My role, from the backend's answer about me (GET /api/v1/account/profile/;
  // P5-AD4), never from storage or the address.
  async myRole() {
    const me = await request<{ role: string }>('/api/v1/account/profile/', {
      skipErrorHandler: true,
    });
    return me.role;
  },
};
