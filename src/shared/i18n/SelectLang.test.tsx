// Unit tests (FU) for the login page's language menu (plan 2, Step 6), ported
// from Umi's SelectLang (src/.umi/plugin-locale/SelectLang.tsx).
//
// Story WFND.D4.DV.J4.A2: the languages behave as they do today. Umi's menu
// lists the app's languages, each with its flag and name, and choosing one
// switches to it with a reload (Umi's default); the end-to-end test
// e2e/safety-net/languages.spec.ts pins the reload itself.
import { taggedIt } from '@root/tests/taggedIt';
import { beforeEach, describe, expect, vi } from 'vitest';
import { render } from 'vitest-browser-react';
import SelectLang from './SelectLang';

// Every test here proves this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WFND.D4.DV.J4.A2');

const mocks = vi.hoisted(() => ({ setLocale: vi.fn() }));

vi.mock('./locale', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./locale')>()),
  setLocale: mocks.setLocale,
}));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.setItem('locale', 'en-US');
});

describe('SelectLang', () => {
  it("lists the app's 8 languages, each with its flag and name, as Umi's menu did", async () => {
    const screen = await render(<SelectLang />);

    // The globe, named by the language's word for "Language".
    await screen.getByLabelText('Language').hover();

    for (const label of [
      'বাংলা',
      'English',
      'فارسی',
      'Bahasa Indonesia',
      '日本語',
      'Português',
      '简体中文',
      '繁體中文',
    ]) {
      // Each item shows its flag, named by the language, then the name.
      await expect
        .element(screen.getByRole('img', { name: label }))
        .toBeVisible();
    }
  });

  it('switches to the language chosen, with a reload, as Umi did', async () => {
    const screen = await render(<SelectLang />);
    await screen.getByLabelText('Language').hover();

    await screen.getByRole('menuitem', { name: /简体中文/ }).click();

    // setLocale's second argument says whether to reload; Umi's menu passed
    // none, so setLocale's default, a reload, applied.
    expect(mocks.setLocale).toHaveBeenCalledWith('zh-CN', undefined);
  });
});
