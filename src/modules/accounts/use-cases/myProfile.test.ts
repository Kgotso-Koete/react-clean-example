// Unit tests (FU) for seeing and changing one's own profile (plan 3, Step 7),
// with a fake in place of the port the use cases declare (ProfileGateway),
// so no request is sent: what's checked is what the use cases ask of it.
//
// Stories:
// - WACC.D2.US.J2.A1: I see my own profile.
// - WACC.D2.US.J2.A2: I change my username, email, phone number or
//   description: only the fields I changed are sent; a changed email needs my
//   current password; "Remove description" sends null; a value the backend
//   would refuse is refused at its field, and nothing is sent.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect, vi } from 'vitest';
import type { Profile } from '../domain/Profile';
import { getMyProfile, type ProfileForm, updateMyProfile } from './myProfile';
import { type ProfileGateway, ProfileRefused } from './ProfileGateway';

// Most tests here prove WACC.D2.US.J2.A2; getMyProfile's prove A1.
const it = taggedIt('WACC.D2.US.J2.A2');

// The profile as the backend last answered.
const PETER: Profile = {
  id: 'b0000000-0000-0000-0000-000000000002',
  username: 'peter-parker',
  email: 'peter@example.com',
  phoneNumber: '0821000002',
  role: 'user',
  isActive: true,
  createdAt: '2026-12-01T09:00:00Z',
  updatedAt: '2026-12-01T09:00:00Z',
  description: 'Friendly neighbourhood.',
};

// The form as it opens: the profile's own values.
const untouched: ProfileForm = {
  username: PETER.username,
  email: PETER.email,
  phoneNumber: PETER.phoneNumber,
  description: PETER.description ?? '',
};

// A fake port: answers with the profile, and records what it's asked.
function aGateway(answer: Profile = PETER) {
  return {
    getMine: vi.fn(async () => answer),
    updateMine: vi.fn(async () => answer),
  } satisfies ProfileGateway;
}

describe('getMyProfile', () => {
  const it = taggedIt('WACC.D2.US.J2.A1');

  it('asks the port for my own profile, and gives it as it came', async () => {
    const gateway = aGateway();

    expect(await getMyProfile(gateway)).toEqual(PETER);
    expect(gateway.getMine).toHaveBeenCalledTimes(1);
  });
});

describe('updateMyProfile', () => {
  it('sends only the fields I changed', async () => {
    const gateway = aGateway();

    await updateMyProfile(gateway, PETER, {
      ...untouched,
      username: 'spider-man',
      phoneNumber: '0821000099',
    });

    expect(gateway.updateMine).toHaveBeenCalledWith({
      username: 'spider-man',
      phoneNumber: '0821000099',
    });
  });

  it('gives back what the backend answered', async () => {
    const answered = { ...PETER, username: 'spider-man' };
    const gateway = aGateway(answered);

    const after = await updateMyProfile(gateway, PETER, {
      ...untouched,
      username: 'spider-man',
    });

    expect(after).toEqual(answered);
  });

  it('sends nothing when nothing changed, an email differing only in case included', async () => {
    const gateway = aGateway();

    const after = await updateMyProfile(gateway, PETER, {
      ...untouched,
      email: ' Peter@Example.com ',
    });

    expect(gateway.updateMine).not.toHaveBeenCalled();
    expect(after).toEqual(PETER);
  });

  it('asks for my current password when my email changes, and sends nothing without it', async () => {
    const gateway = aGateway();

    await expect(
      updateMyProfile(gateway, PETER, {
        ...untouched,
        email: 'spidey@example.com',
      }),
    ).rejects.toEqual(
      new ProfileRefused('currentPassword', 'accounts.password.needed'),
    );
    expect(gateway.updateMine).not.toHaveBeenCalled();
  });

  it('sends the new email with my current password', async () => {
    const gateway = aGateway();

    await updateMyProfile(gateway, PETER, {
      ...untouched,
      email: 'Spidey@Example.com',
      currentPassword: 'ant.design',
    });

    expect(gateway.updateMine).toHaveBeenCalledWith({
      email: 'spidey@example.com',
      currentPassword: 'ant.design',
    });
  });

  it('sends null to remove my description', async () => {
    const gateway = aGateway();

    await updateMyProfile(gateway, PETER, {
      ...untouched,
      removeDescription: true,
    });

    expect(gateway.updateMine).toHaveBeenCalledWith({ description: null });
  });

  it('refuses a value the backend would refuse at its field, and sends nothing', async () => {
    const gateway = aGateway();

    await expect(
      updateMyProfile(gateway, PETER, { ...untouched, username: 'pp' }),
    ).rejects.toEqual(
      new ProfileRefused('username', 'accounts.username.length'),
    );
    await expect(
      updateMyProfile(gateway, PETER, { ...untouched, description: '   ' }),
    ).rejects.toEqual(
      new ProfileRefused('description', 'accounts.description.blank'),
    );
    expect(gateway.updateMine).not.toHaveBeenCalled();
  });
});
