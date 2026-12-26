// Gives the pages their language (plan 2, Step 6; Decision 3), as Umi's
// _LocaleContainer did (src/.umi/plugin-locale/locale.tsx): react-intl's
// translations, antd's own components' language and direction, and dayjs's,
// all following the chosen language, and all switching in place when it
// changes without a reload.
import { ConfigProvider } from 'antd';
import dayjs from 'dayjs';
import { type ReactNode, useLayoutEffect, useState } from 'react';
import { RawIntlProvider } from 'react-intl';
import { getDirection, getIntl, getLocale, onLocaleChange } from './locale';
import { localeInfo } from './messages';

const LocaleProvider = ({ children }: { children: ReactNode }) => {
  const [locale, setLocaleState] = useState(() => {
    const first = getLocale();
    // dayjs's language from the start, as Umi set it at start-up.
    dayjs.locale(localeInfo[first]?.dayjsLocale || '');
    return first;
  });

  useLayoutEffect(
    () =>
      onLocaleChange((next) => {
        dayjs.locale(localeInfo[next]?.dayjsLocale || 'en');
        setLocaleState(next);
      }),
    [],
  );

  return (
    <ConfigProvider
      direction={getDirection()}
      locale={(localeInfo[locale]?.antd ?? {}) as any}
    >
      <RawIntlProvider value={getIntl(locale)}>{children}</RawIntlProvider>
    </ConfigProvider>
  );
};

export default LocaleProvider;
