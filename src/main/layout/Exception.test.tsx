// Unit tests (FU) for the layout's 403 and 404, shown in place of a page
// (plan 2, Step 4; Decision 12).
//
// Story WADM.D4.US.J4.A2: a page my role can't open says so plainly, in my
// language, inside the usual layout, keeping its address. Umi's layout showed
// the same 403 in place but hard-coded in Chinese
// (src/.umi/plugin-layout/Exception.tsx, line 25); ours takes the text from
// the selected language's messages, the same message the /exception/403 page
// shows.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import enUS from '@/locales/en-US';
import Exception from './Exception';

// Every test here proves this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WADM.D4.US.J4.A2');

// The English messages, as the selected language's (our languages since
// plan 2's Step 6).
vi.mock('@shared/i18n', () => ({
  useIntl: () => ({
    formatMessage: ({ id }: { id: string }) =>
      (enUS as Record<string, string>)[id] ?? id,
  }),
}));

// Navigation comes from React Router since plan 2's Step 7.
vi.mock('react-router', () => ({
  useNavigate: () => vi.fn(),
}));

describe('Exception', () => {
  it('shows the 403 in place of a page the person may not open, in their language', async () => {
    const screen = await render(
      <Exception route={{ path: '/admin/sub-page', unaccessible: true }}>
        <p>the admin page</p>
      </Exception>,
    );

    await expect
      .element(
        screen.getByText('Sorry, you are not authorized to access this page.'),
      )
      .toBeVisible();
    // Nothing of the page itself shows.
    expect(screen.getByText('the admin page').elements()).toHaveLength(0);
  });

  it('shows the 404 when no route matches the address', async () => {
    const screen = await render(
      <Exception route={undefined}>
        <p>a page</p>
      </Exception>,
    );

    await expect
      .element(screen.getByText('Sorry, the page you visited does not exist.'))
      .toBeVisible();
  });

  it('shows the page itself otherwise', async () => {
    const screen = await render(
      <Exception route={{ path: '/welcome' }}>
        <p>the welcome page</p>
      </Exception>,
    );

    await expect.element(screen.getByText('the welcome page')).toBeVisible();
  });
});
