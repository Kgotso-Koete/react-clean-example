// An organization as I see it in my list (plan 6; WORG.D1.OM.J1.A1): what
// the backend gives (GET /api/v1/organizations/), in our own names. `role` is
// my organization role there (P6-AD6), judged by organizationRoles.ts.
export type Organization = {
  id: string;
  name: string;
  description: string;
  role: string;
  memberCount: number;
  createdAt: string;
};

export type OrganizationSort = 'createdAt' | 'name';
