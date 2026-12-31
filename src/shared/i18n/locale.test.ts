// Unit tests (FU) for choosing and switching the language (plan 2, Step 6;
// Decision 3), our own copy of what Umi's language plugin did
// (src/.umi/plugin-locale/localeExports.ts).
//
// Story WFND.D4.DV.J4.A2: the language the app first shows, and switching
// it, behave as they do today. Plan 8 changes the fallback to English on
// purpose; until then it's Umi's Chinese.
//
// Since plan 3's Step 2 the languages are handed in at start-up
// (setLanguages), so this shared code never imports the list of language
// files; tests/setupTests.ts hands in the app's own list, as src/main.tsx
// does, so the tests below see what the app shows. Story WMOD.D5.DV.J5.A2.
import { taggedIt } from '@root/tests/taggedIt';
import { afterEach, beforeEach, describe, expect } from 'vitest';
import {
  getAllLocales,
  getDirection,
  getIntl,
  getLocale,
  onLocaleChange,
  setLanguages,
  setLocale,
} from './locale';

// Most tests here prove this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WFND.D4.DV.J4.A2');

// A made-up list of languages, to show the engine uses what it's handed.
const MADE_UP = {
  'en-US': {
    messages: { 'menu.welcome': 'Hello from a made-up list' },
    antd: {},
    dayjsLocale: 'en',
  },
  'zh-CN': {
    messages: { 'menu.welcome': '编造' },
    antd: {},
    dayjsLocale: 'zh-cn',
  },
};

describe('setLanguages', () => {
  // Its own story: the shell is handed what it needs at start-up.
  const it = taggedIt('WMOD.D5.DV.J5.A2');

  it('translates with the languages handed in at start-up, and lists them', () => {
    localStorage.setItem('locale', 'en-US');
    const appLanguages = setLanguages(MADE_UP);
    try {
      expect(getIntl().formatMessage({ id: 'menu.welcome' })).toBe(
        'Hello from a made-up list',
      );
      expect(getAllLocales()).toEqual(['en-US', 'zh-CN']);
    } finally {
      setLanguages(appLanguages);
    }
  });

  it('asking for a translation before any language is handed in fails, saying so', () => {
    const appLanguages = setLanguages({});
    try {
      expect(() => getIntl('en-US')).toThrow(
        'i18n: no languages were handed in at start-up (setLanguages)',
      );
    } finally {
      setLanguages(appLanguages);
    }
  });
});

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
