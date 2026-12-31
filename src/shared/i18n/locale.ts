// Choosing and switching the language (plan 2, Step 6; Decision 3): our own
// copy of what Umi's language plugin did (src/.umi/plugin-locale/
// localeExports.ts), over react-intl.
//
// The first language is the one saved in this browser, then the browser's own
// language exactly as it gives it, then Chinese. A language the app doesn't
// have gets the Chinese messages. Plan 8 changes that fallback to English
// on purpose. One name changed: the choice is saved under `locale`, where
// Umi used `umi_locale` (the plan's Goal: nothing before 1.0.0 carries
// browser data across an upgrade, AGENTS.md Clause 6.12).
//
// The languages themselves are handed in at start-up (plan 3, Step 2): this
// engine is shared code (it moves to src/shared/), and the list of language
// files is the app's, put together by src/main/ from upstream's files and
// each module's, so the engine never imports it.
import { createIntl, type IntlShape } from 'react-intl';

// One language: its messages, antd's own components' language, and dayjs's.
export type LocaleInfo = {
  messages: Record<string, string>;
  // antd's own components' language.
  antd: object;
  // dayjs's name for the language.
  dayjsLocale: string;
};

let localeInfo: Record<string, LocaleInfo> = {};

// Hands in the app's languages, at start-up; returns the ones it replaces, so
// a test can put them back.
export function setLanguages(languages: Record<string, LocaleInfo>) {
  const previous = localeInfo;
  localeInfo = languages;
  intlByLocale.clear();
  return previous;
}

// One language's details, or undefined for a language the app doesn't have.
export function getLanguage(locale: string): LocaleInfo | undefined {
  return localeInfo[locale];
}

const STORAGE_KEY = 'locale';
const FALLBACK_LOCALE = 'zh-CN';

// Saving needs storage the browser allows, as Umi checked.
const canSave = () =>
  typeof navigator !== 'undefined' &&
  navigator.cookieEnabled &&
  typeof localStorage !== 'undefined';

export function getLocale() {
  const saved = canSave() ? localStorage.getItem(STORAGE_KEY) : '';
  const browser =
    typeof navigator !== 'undefined' && typeof navigator.language === 'string'
      ? navigator.language
      : '';
  return saved || browser || FALLBACK_LOCALE;
}

// One react-intl object per language, made on first use.
const intlByLocale = new Map<string, IntlShape>();

// The translations for `locale` (by default the current language), for code
// inside and outside React, as Umi's getIntl was.
export function getIntl(locale: string = getLocale()) {
  if (Object.keys(localeInfo).length === 0) {
    throw new Error(
      'i18n: no languages were handed in at start-up (setLanguages)',
    );
  }
  const known = localeInfo[locale] ? locale : FALLBACK_LOCALE;
  if (!localeInfo[locale]) {
    console.warn(
      `The language ${locale} isn't one of the app's; using ${FALLBACK_LOCALE}.`,
    );
  }
  let intl = intlByLocale.get(known);
  if (!intl) {
    intl = createIntl({ locale: known, messages: localeInfo[known].messages });
    intlByLocale.set(known, intl);
  }
  return intl;
}

// Whoever wants to hear about a change of language (the provider).
const listeners = new Set<(locale: string) => void>();

export function onLocaleChange(listener: (locale: string) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Switches to `lang`: saves it, then reloads the page (Umi's default), or,
// with realReload false (the header's menu), switches in place and fires the
// browser's "languagechange" event, as Umi did.
export function setLocale(lang: string, realReload = true) {
  if (getLocale() === lang) return;
  if (canSave()) localStorage.setItem(STORAGE_KEY, lang || '');
  if (realReload) {
    window.location.reload();
    return;
  }
  for (const listener of listeners) listener(lang);
  window.dispatchEvent(new Event('languagechange'));
}

// Right to left for Hebrew, Arabic, Persian and Kurdish, as Umi did.
export function getDirection() {
  const rtlLanguages = ['he', 'ar', 'fa', 'ku'];
  const locale = getLocale();
  return rtlLanguages.some((prefix) => locale.startsWith(prefix))
    ? 'rtl'
    : 'ltr';
}

export function getAllLocales() {
  return Object.keys(localeInfo);
}
