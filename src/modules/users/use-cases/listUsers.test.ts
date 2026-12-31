// Unit tests (FU) for listing accounts (plan 5, Step 2), with a fake in place
// of the port.
//
// Story WADM.D1.US.J1.A1: every account, a page at a time, sorted the way I
// choose; 20 a page by default, most recently changed first.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect, vi } from 'vitest';
import { listUsers } from './listUsers';
import type { UsersGateway } from './UsersGateway';

const it = taggedIt('WADM.D1.US.J1.A1');

function aGateway() {
  return {
    list: vi.fn(async () => ({ users: [], total: 0 })),
  } satisfies Pick<UsersGateway, 'list'>;
}

describe('listUsers', () => {
  it('asks for the first 20, most recently changed first, by default', async () => {
    const gateway = aGateway();

    await listUsers(gateway, {});

    expect(gateway.list).toHaveBeenCalledWith({
      limit: 20,
      offset: 0,
      sortBy: 'updatedAt',
      order: 'desc',
    });
  });

  it('turns a page and its size into where to start, and keeps the sort asked for', async () => {
    const gateway = aGateway();

    await listUsers(gateway, {
      page: 3,
      pageSize: 10,
      sortBy: 'username',
      order: 'asc',
    });

    expect(gateway.list).toHaveBeenCalledWith({
      limit: 10,
      offset: 20,
      sortBy: 'username',
      order: 'asc',
    });
  });
});
