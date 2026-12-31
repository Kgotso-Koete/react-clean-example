// My organizations (plan 6, Step 2): listing them, a page at a time, newest
// first unless I choose (WORG.D1.OM.J1.A1), and creating one, its name and
// description checked against the backend's rules before sending
// (WORG.D1.US.J1.A1; P6-AD5).
import type { OrganizationSort } from '../domain/Organization';
import { descriptionProblem, nameProblem } from '../domain/organizationFields';
import type { MinePage, OrganizationsGateway } from './OrganizationsGateway';
import { Refused } from './Refused';

export type MineRequest = {
  page?: number;
  pageSize?: number;
  sortBy?: OrganizationSort;
  order?: 'asc' | 'desc';
};

export function listMine(
  gateway: Pick<OrganizationsGateway, 'mine'>,
  { page = 1, pageSize = 20, sortBy, order }: MineRequest,
): Promise<MinePage> {
  return gateway.mine({
    limit: pageSize,
    offset: (page - 1) * pageSize,
    sortBy: sortBy ?? 'createdAt',
    order: sortBy ? (order ?? 'asc') : 'desc',
  });
}

export async function createOrganization(
  gateway: Pick<OrganizationsGateway, 'create'>,
  form: { name: string; description: string },
): Promise<string> {
  const fields: Record<string, string> = {};
  const name = nameProblem(form.name ?? '');
  if (name) fields.name = name;
  const description = descriptionProblem(form.description ?? '');
  if (description) fields.description = description;
  if (Object.keys(fields).length > 0) throw new Refused(fields);
  return gateway.create(form);
}
