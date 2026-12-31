// Unit tests (FU) for listing my organizations and creating one (plan 6,
// Step 2), with a fake in place of the port.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect, vi } from 'vitest';
import { createOrganization, listMine } from './myOrganizations';
import type { OrganizationsGateway } from './OrganizationsGateway';
import { Refused } from './Refused';

function aGateway() {
  return {
    mine: vi.fn(async () => ({ organizations: [], total: 0 })),
    create: vi.fn(async () => 'a0000000-0000-4000-8000-000000000099'),
  } satisfies Pick<OrganizationsGateway, 'mine' | 'create'>;
}

// Story WORG.D1.OM.J1.A1: my organizations, 20 a page, newest first.
describe('listMine', () => {
  const it = taggedIt('WORG.D1.OM.J1.A1');

  it('asks for the first 20, newest first, by default; a page as where to start', async () => {
    const gateway = aGateway();

    await listMine(gateway, {});
    expect(gateway.mine).toHaveBeenCalledWith({
      limit: 20,
      offset: 0,
      sortBy: 'createdAt',
      order: 'desc',
    });

    await listMine(gateway, { page: 2, sortBy: 'name', order: 'asc' });
    expect(gateway.mine).toHaveBeenLastCalledWith({
      limit: 20,
      offset: 20,
      sortBy: 'name',
      order: 'asc',
    });
  });
});

// Story WORG.D1.US.J1.A1: create an organization; the rules are checked
// before sending.
describe('createOrganization', () => {
  const it = taggedIt('WORG.D1.US.J1.A1');

  it('sends a name and description that keep the rules, and gives the new id', async () => {
    const gateway = aGateway();

    const id = await createOrganization(gateway, {
      name: 'Fantastic Four',
      description: 'A family of explorers.',
    });

    expect(gateway.create).toHaveBeenCalledWith({
      name: 'Fantastic Four',
      description: 'A family of explorers.',
    });
    expect(id).toBe('a0000000-0000-4000-8000-000000000099');
  });

  it('refuses each broken rule at its field, and sends nothing', async () => {
    const gateway = aGateway();

    await expect(
      createOrganization(gateway, { name: 'Four!', description: '' }),
    ).rejects.toEqual(
      new Refused({
        name: 'organizations.name.characters',
        description: 'organizations.description.length',
      }),
    );
    expect(gateway.create).not.toHaveBeenCalled();
  });
});
