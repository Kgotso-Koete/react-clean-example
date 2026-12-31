// A row of an organization's members list (plan 6, Step 3;
// WORG.D3.OM.J3.A1): an accepted member, or an invitation, which the backend
// keeps in the same row. Usernames and roles only, never an email or phone.
export type Member = {
  membershipId: string;
  username: string;
  role: string;
  acceptedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
};

export type MemberState = 'accepted' | 'pending' | 'expired';

// The backend sends no state, only dates (P6-AD4): accepted once accepted;
// otherwise pending until it expires, then expired.
export function memberState(
  member: Pick<Member, 'acceptedAt' | 'expiresAt'>,
  now = Date.now(),
): MemberState {
  if (member.acceptedAt) return 'accepted';
  return Date.parse(member.expiresAt ?? '') > now ? 'pending' : 'expired';
}

export type MemberSort = 'createdAt' | 'role';
