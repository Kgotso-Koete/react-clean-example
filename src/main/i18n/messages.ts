// The app's languages (plan 2, Step 6; Decision 3): for each, its messages
// (upstream's src/locales/), antd's own components' language, and dayjs's,
// as Umi's language plugin listed them (src/.umi/plugin-locale/
// localeExports.ts, localeInfo). Plan 8 changes which of them the menu
// offers. src/main/index.tsx hands the list to the language engine at
// start-up (setLanguages, plan 3's Step 2), and tests/setupTests.ts does the
// same for the tests.
import bnBD from 'antd/es/locale/bn_BD';
import enUS from 'antd/es/locale/en_US';
import faIR from 'antd/es/locale/fa_IR';
import idID from 'antd/es/locale/id_ID';
import jaJP from 'antd/es/locale/ja_JP';
import ptBR from 'antd/es/locale/pt_BR';
import zhCN from 'antd/es/locale/zh_CN';
import zhTW from 'antd/es/locale/zh_TW';
import 'dayjs/locale/bn-bd';
import 'dayjs/locale/en';
import 'dayjs/locale/fa';
import 'dayjs/locale/id';
import 'dayjs/locale/ja';
import 'dayjs/locale/pt-br';
import 'dayjs/locale/zh-cn';
import 'dayjs/locale/zh-tw';
import type { LocaleInfo } from '@shared/i18n/locale';
import messagesBnBD from '@/locales/bn-BD';
import messagesEnUS from '@/locales/en-US';
import messagesFaIR from '@/locales/fa-IR';
import messagesIdID from '@/locales/id-ID';
import messagesJaJP from '@/locales/ja-JP';
import messagesPtBR from '@/locales/pt-BR';
import messagesZhCN from '@/locales/zh-CN';
import messagesZhTW from '@/locales/zh-TW';

// Nested messages ({ a: { b: 'x' } }) flattened to 'a.b', as Umi did; the
// files in src/locales/ are already flat, so this is a safeguard.
function flattenMessages(
  nested: Record<string, any>,
  prefix = '',
): Record<string, string> {
  return Object.keys(nested).reduce<Record<string, string>>((all, key) => {
    const value = nested[key];
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') {
      all[fullKey] = value;
    } else {
      Object.assign(all, flattenMessages(value, fullKey));
    }
    return all;
  }, {});
}

// In Umi's order (alphabetical), which the language menus keep.
export const localeInfo: Record<string, LocaleInfo> = {
  'bn-BD': {
    messages: flattenMessages(messagesBnBD),
    antd: bnBD,
    dayjsLocale: 'bn-bd',
  },
  'en-US': {
    messages: flattenMessages(messagesEnUS),
    antd: enUS,
    dayjsLocale: 'en',
  },
  'fa-IR': {
    messages: flattenMessages(messagesFaIR),
    antd: faIR,
    dayjsLocale: 'fa',
  },
  'id-ID': {
    messages: flattenMessages(messagesIdID),
    antd: idID,
    dayjsLocale: 'id',
  },
  'ja-JP': {
    messages: flattenMessages(messagesJaJP),
    antd: jaJP,
    dayjsLocale: 'ja',
  },
  'pt-BR': {
    messages: flattenMessages(messagesPtBR),
    antd: ptBR,
    dayjsLocale: 'pt-br',
  },
  'zh-CN': {
    messages: flattenMessages(messagesZhCN),
    antd: zhCN,
    dayjsLocale: 'zh-cn',
  },
  'zh-TW': {
    messages: flattenMessages(messagesZhTW),
    antd: zhTW,
    dayjsLocale: 'zh-tw',
  },
};
