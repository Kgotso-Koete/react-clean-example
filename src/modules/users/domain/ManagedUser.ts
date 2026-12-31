// An account as a platform admin looks after it (plan 5; WADM.D1.US.J1.A1):
// what the backend's user list gives for each (GET /api/v1/users/), in our
// own names. `role` is the backend's platform role, which the platform roles
// (src/shared/auth/platformRoles.ts) judge; `active` is whether it may log in.
export type ManagedUser = {
  id: string;
  username: string;
  email: string;
  phoneNumber: string;
  role: string;
  active: boolean;
  description: string | null;
  createdAt: string;
  updatedAt: string;
};

// The columns the backend can sort by, in our names.
export type UserSort =
  | 'username'
  | 'role'
  | 'active'
  | 'createdAt'
  | 'updatedAt';
