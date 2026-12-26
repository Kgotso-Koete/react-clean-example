// Unit tests (FU) for choosing and switching the language (plan 2, Step 6;
// Decision 3), our own copy of what Umi's language plugin did
// (src/.umi/plugin-locale/localeExports.ts).
//
// Story WFND.D4.DV.J4.A2: the language the app first shows, and switching
// it, behave as they do today. Plan 8 changes the fallback to English on
// purpose; until then it's Umi's Chinese.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  getAllLocales,
  getDirection,
  getIntl,
  getLocale,
  onLocaleChange,
  setLocale,
} from './locale';

// The browser's own language, which a test can pretend.
const realLanguage = navigator.language;
function pretendBrowserLanguage(language: string) {
  Object.defineProperty(navigator, 'language', {
    value: language,
    configurable: true,
  });
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  pretendBrowserLanguage(realLanguage);
  localStorage.clear();
});

describe('getLocale', () => {
  it("takes the language saved in this browser first, as Umi's umi_locale was", () => {
    localStorage.setItem('locale', 'ja-JP');
    pretendBrowserLanguage('en-US');

    expect(getLocale()).toBe('ja-JP');
  });

  it("then the browser's own language, exactly as the browser says it", () => {
    pretendBrowserLanguage('en-GB');

    expect(getLocale()).toBe('en-GB');
  });

  it('then Chinese, when the browser gives none', () => {
    pretendBrowserLanguage('');

    expect(getLocale()).toBe('zh-CN');
  });
});

describe('getIntl', () => {
  it("translates in the chosen language's messages", () => {
    localStorage.setItem('locale', 'en-US');

    expect(getIntl().formatMessage({ id: 'menu.welcome' })).toBe('Welcome');
  });

  it("falls back to the Chinese messages for a language the app doesn't have, as Umi did", () => {
    pretendBrowserLanguage('en-GB');

    expect(getIntl().formatMessage({ id: 'menu.welcome' })).toBe('欢迎');
  });
});

describe('setLocale', () => {
  it('saves the choice, tells whoever listens, and fires the browser\'s "languagechange", without reloading when asked not to', () => {
    localStorage.setItem('locale', 'en-US');
    const heard: string[] = [];
    const stopListening = onLocaleChange((locale) => heard.push(locale));
    let languageChanged = false;
    const onLanguageChange = () => {
      languageChanged = true;
    };
    window.addEventListener('languagechange', onLanguageChange);

    setLocale('zh-CN', false);

    expect(localStorage.getItem('locale')).toBe('zh-CN');
    expect(getLocale()).toBe('zh-CN');
    expect(heard).toEqual(['zh-CN']);
    expect(languageChanged).toBe(true);
    expect(getIntl().formatMessage({ id: 'menu.welcome' })).toBe('欢迎');
    stopListening();
    window.removeEventListener('languagechange', onLanguageChange);
  });

  it('does nothing when the language is already the chosen one', () => {
    localStorage.setItem('locale', 'zh-CN');
    const heard: string[] = [];
    const stopListening = onLocaleChange((locale) => heard.push(locale));

    setLocale('zh-CN', false);

    expect(heard).toEqual([]);
    stopListening();
  });
});

describe('getDirection', () => {
  it('turns the page right to left for Persian, as Umi did, and leaves others left to right', () => {
    localStorage.setItem('locale', 'fa-IR');
    expect(getDirection()).toBe('rtl');

    localStorage.setItem('locale', 'en-US');
    expect(getDirection()).toBe('ltr');
  });
});

describe('getAllLocales', () => {
  it("lists upstream's 8 languages, in Umi's order", () => {
    expect(getAllLocales()).toEqual([
      'bn-BD',
      'en-US',
      'fa-IR',
      'id-ID',
      'ja-JP',
      'pt-BR',
      'zh-CN',
      'zh-TW',
    ]);
  });
});
