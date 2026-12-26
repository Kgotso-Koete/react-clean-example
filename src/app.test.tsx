// Unit tests (FU) for src/app.tsx, Umi's start-up settings.
//
// Until react-clean-example's plan 2, Step 5, this file held upstream's six
// tests of getInitialState, which Umi ran at start-up. getInitialState went
// with Umi's initialState (Decision 5), and each test moved, behaviour for
// behaviour, to the code that now does its job:
// - the person fetched when not on the login page, without an error message:
//   src/platform/auth/currentUser.test.tsx and RequireUser.test.tsx
// - a 401 sending the visit to the login page, the address encoded:
//   src/platform/auth/RequireUser.test.tsx and loginPath.test.ts
// - nobody fetched on the login page: src/platform/auth/RequireUser.test.tsx
// - the settings starting as config/defaultSettings.ts:
//   src/platform/layout/settings.test.tsx
// - fetchUserInfo returning the person: src/platform/auth/currentUser.test.tsx
import { useQueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import { useIntl } from '@/platform/i18n';
import { useLayoutSettings } from '@/platform/layout/settings';
import { rootContainer } from './app';

// Heavy dependencies app.tsx imports, mocked before importing it (vi.mock is
// hoisted above the imports).
vi.mock('react-router', () => ({
  Link: ({ children }: any) => children,
}));

vi.mock('@/components', () => ({
  AvatarDropdown: () => null,
  DocLink: () => null,
  ErrorBoundary: ({ children }: any) => children,
  Footer: () => null,
  LangDropdown: () => null,
  OfflineBanner: () => null,
  VersionDropdown: () => null,
}));

vi.mock('@ant-design/pro-components', () => ({
  SettingDrawer: () => null,
}));

// Our layout and login check (plan 2, steps 4 and 5), which app.tsx puts
// around the routes; these tests are about rootContainer.
vi.mock('@/platform/layout/Layout', () => ({
  default: () => null,
}));

vi.mock('@/platform/auth/RequireUser', () => ({
  default: () => null,
}));

// Plan 2, Step 5: rootContainer gives every page our TanStack Query client
// and the layout settings, as Umi's react-query plugin and its initialState
// did (src/.umi/plugin-reactQuery/runtime.tsx).
// A page that needs both, as upstream's pages and our layout do.
function APage() {
  const client = useQueryClient();
  const { drawerOpen } = useLayoutSettings();
  return (
    <p>
      {client ? 'has a client' : 'no client'},{' '}
      {drawerOpen ? 'drawer open' : 'drawer closed'}
    </p>
  );
}

describe('app rootContainer', () => {
  it('gives the pages a TanStack Query client and the layout settings', async () => {
    const screen = await render(rootContainer(<APage />));

    await expect
      .element(screen.getByText('has a client, drawer closed'))
      .toBeVisible();
  });

  // Plan 2, Step 6: and their language, as Umi's language plugin did
  // (src/.umi/plugin-locale/runtime.tsx).
  it("gives the pages the chosen language's messages", async () => {
    localStorage.setItem('locale', 'en-US');

    const screen = await render(rootContainer(<AWelcome />));

    await expect.element(screen.getByText('Welcome')).toBeVisible();
    localStorage.removeItem('locale');
  });
});

// A page with one translated word.
function AWelcome() {
  return <p>{useIntl().formatMessage({ id: 'menu.welcome' })}</p>;
}
