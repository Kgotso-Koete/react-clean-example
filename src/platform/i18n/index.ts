// The app's languages (plan 2, Step 6; Decision 3): what the pages import in
// place of Umi's language plugin (`@umijs/max`'s useIntl, FormattedMessage,
// getIntl, getLocale, setLocale, getAllLocales and SelectLang). react-intl's
// own hook and component are re-exported as they are; the rest is ours.
export { FormattedMessage, useIntl } from 'react-intl';
export { default as LocaleProvider } from './LocaleProvider';
export {
  getAllLocales,
  getDirection,
  getIntl,
  getLocale,
  onLocaleChange,
  setLocale,
} from './locale';
export { default as SelectLang } from './SelectLang';
