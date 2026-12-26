// The login page's language menu (plan 2, Step 6), ported from Umi's
// SelectLang (src/.umi/plugin-locale/SelectLang.tsx): a globe whose dropdown
// lists the app's languages, each with its flag and name; choosing one
// switches to it, with a reload unless `reload` is false.
//
// Ported as it looked, with two differences that change nothing on screen:
// only the app's 8 languages' labels are kept from Umi's table of 56, and the
// globe is named by the language's word for "Language" (`aria-label`), which
// Umi meant as its `title` but looked up wrongly, so it never showed.
import { Dropdown } from 'antd';
import type { CSSProperties } from 'react';
import { useState } from 'react';
import { getAllLocales, getLocale, setLocale } from './locale';

// The labels Umi's table gave the app's languages.
const LANGUAGES: Record<
  string,
  { label: string; icon: string; title: string }
> = {
  'bn-BD': { label: 'বাংলা', icon: '🇧🇩', title: 'ভাষা' },
  'en-US': { label: 'English', icon: '🇺🇸', title: 'Language' },
  'fa-IR': { label: 'فارسی', icon: '🇮🇷', title: 'زبان' },
  'id-ID': { label: 'Bahasa Indonesia', icon: '🇮🇩', title: 'Bahasa' },
  'ja-JP': { label: '日本語', icon: '🇯🇵', title: '言語' },
  'pt-BR': { label: 'Português', icon: '🇧🇷', title: 'Idiomas' },
  'zh-CN': { label: '简体中文', icon: '🇨🇳', title: '语言' },
  'zh-TW': { label: '繁體中文', icon: '🇭🇰', title: '語言' },
};

type Props = {
  // Whether choosing reloads the page; Umi's default, a reload, applies when
  // it's left out.
  reload?: boolean;
  style?: CSSProperties;
};

const SelectLang = ({ reload, style }: Props) => {
  const [selectedLang, setSelectedLang] = useState(() => getLocale());

  const items = getAllLocales().map((lang) => {
    const { label, icon } = LANGUAGES[lang] ?? {
      label: lang,
      icon: '🌐',
    };
    return {
      key: lang,
      style: { minWidth: '160px' },
      label: (
        <>
          <span role="img" aria-label={label} style={{ marginRight: '8px' }}>
            {icon}
          </span>
          {label}
        </>
      ),
    };
  });

  return (
    <Dropdown
      placement="bottomRight"
      menu={{
        selectedKeys: [selectedLang],
        items,
        onClick: ({ key }) => {
          setLocale(key, reload);
          setSelectedLang(getLocale());
        },
      }}
    >
      <span
        role="img"
        aria-label={LANGUAGES[selectedLang]?.title ?? 'Language'}
        style={{
          cursor: 'pointer',
          padding: '12px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 18,
          verticalAlign: 'middle',
          ...style,
        }}
      >
        <i className="anticon">
          <svg
            viewBox="0 0 24 24"
            focusable="false"
            width="1em"
            height="1em"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M0 0h24v24H0z" fill="none" />
            <path d="M12.87 15.07l-2.54-2.51.03-.03c1.74-1.94 2.98-4.17 3.71-6.53H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z " />
          </svg>
        </i>
      </span>
    </Dropdown>
  );
};

export default SelectLang;
