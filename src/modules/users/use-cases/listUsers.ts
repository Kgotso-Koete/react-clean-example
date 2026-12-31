// Listing accounts (plan 5, Step 2; WADM.D1.US.J1.A1): the table asks for a
// page by its number and size, as a person sees it; the backend wants where
// to start (offset) and how many (limit). 20 a page, most recently changed
// first, unless the person chose otherwise.
import type { UserSort } from '../domain/ManagedUser';
import type { UsersGateway, UsersPage } from './UsersGateway';

export type ListRequest = {
  page?: number;
  pageSize?: number;
  sortBy?: UserSort;
  order?: 'asc' | 'desc';
};

export const PAGE_SIZE = 20;

export function listUsers(
  gateway: Pick<UsersGateway, 'list'>,
  { page = 1, pageSize = PAGE_SIZE, sortBy, order }: ListRequest,
): Promise<UsersPage> {
  return gateway.list({
    limit: pageSize,
    offset: (page - 1) * pageSize,
    sortBy: sortBy ?? 'updatedAt',
    order: sortBy ? (order ?? 'asc') : 'desc',
  });
}
