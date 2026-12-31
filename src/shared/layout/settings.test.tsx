// Unit tests (FU) for the layout settings (plan 2, Step 5; Decision 5): a
// small React context in place of the browser's choices Umi kept in its
// `initialState` (`settings`, from config/defaultSettings.ts, and
// `settingDrawerOpen`).
//
// Story WFND.D4.DV.J4.A2: the settings drawer opens from the avatar menu and
// changes the layout. Upstream's src/app.test.tsx pinned that the settings
// start as config/defaultSettings.ts.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { render } from 'vitest-browser-react';
import defaultSettings from '../../../config/defaultSettings';
import { LayoutSettingsProvider, useLayoutSettings } from './settings';

// Every test here proves this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WFND.D4.DV.J4.A2');

function ShowAndChange() {
  const { settings, setSettings, drawerOpen, setDrawerOpen } =
    useLayoutSettings();
  return (
    <>
      <p>layout: {settings.layout}</p>
      <p>drawer: {drawerOpen ? 'open' : 'closed'}</p>
      <button
        type="button"
        onClick={() => setSettings({ ...settings, layout: 'side' })}
      >
        side menu
      </button>
      <button type="button" onClick={() => setDrawerOpen(true)}>
        open drawer
      </button>
    </>
  );
}

describe('useLayoutSettings', () => {
  it('starts as config/defaultSettings.ts says, with the drawer closed', async () => {
    const screen = await render(
      <LayoutSettingsProvider>
        <ShowAndChange />
      </LayoutSettingsProvider>,
    );

    await expect
      .element(screen.getByText(`layout: ${defaultSettings.layout}`))
      .toBeVisible();
    await expect.element(screen.getByText('drawer: closed')).toBeVisible();
  });

  it('keeps the settings the drawer changes, and whether it is open', async () => {
    const screen = await render(
      <LayoutSettingsProvider>
        <ShowAndChange />
      </LayoutSettingsProvider>,
    );

    await screen.getByText('side menu').click();
    await screen.getByText('open drawer').click();

    await expect.element(screen.getByText('layout: side')).toBeVisible();
    await expect.element(screen.getByText('drawer: open')).toBeVisible();
  });
});
