// One's own profile (plan 3, Step 7), in our own names for its fields: what
// the backend's GET /api/v1/account/profile/ answers
// (fastapi-clean-example, src/app/base/core/queries/models/own_profile.py),
// less its `images`, which no screen shows yet. Written by hand until plan 4
// generates the API's types from the backend's schema (plan 2, Step 3).
export type Profile = {
  id: string;
  username: string;
  email: string;
  phoneNumber: string;
  // The backend's role names: 'user', 'admin' or 'super_admin'.
  role: string;
  isActive: boolean;
  // ISO 8601 date-times, as the backend sends them.
  createdAt: string;
  updatedAt: string;
  // null when there is none.
  description: string | null;
};
