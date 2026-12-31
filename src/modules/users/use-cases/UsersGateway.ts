// The port the users use cases ask (plan 5): what they need from the
// backend's user-management routes, in our own names. The adapter
// (infra/usersApi.ts) speaks the backend's; a unit test fakes it.
import type { ManagedUser, UserSort } from '../domain/ManagedUser';

export type UsersQuery = {
  limit: number;
  offset: number;
  sortBy: UserSort;
  order: 'asc' | 'desc';
};

export type UsersPage = { users: ManagedUser[]; total: number };

export type NewUser = {
  username: string;
  email: string;
  phoneNumber: string;
  password: string;
  role: string;
};

// The details a platform admin may correct; null removes the description.
export type UserChanges = {
  username?: string;
  email?: string;
  phoneNumber?: string;
  description?: string | null;
};

export type UsersGateway = {
  // One page of accounts, with how many there are in all.
  list(query: UsersQuery): Promise<UsersPage>;
  // Each refusal comes back as Refused: a field's own message where the
  // backend names one (a 400 or a 409), 'users.gone' for an account that no
  // longer exists (404), 'users.notAllowed' for one my role doesn't manage
  // (403).
  create(account: NewUser): Promise<void>;
  update(id: string, changes: UserChanges): Promise<ManagedUser>;
  setPassword(id: string, password: string): Promise<void>;
  // Switching an account on (true) or off (false); off ends its sessions.
  setActive(id: string, active: boolean): Promise<void>;
  // Giving (true) or taking away (false) admin rights.
  setAdmin(id: string, admin: boolean): Promise<void>;
  // My own platform role, from the backend's answer about me (WADM.D4.US.J4.A1).
  myRole(): Promise<string>;
};
