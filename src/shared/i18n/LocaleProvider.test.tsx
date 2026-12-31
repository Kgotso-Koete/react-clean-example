// Unit tests (FU) for the provider that gives the pages their language
// (plan 2, Step 6; Decision 3): react-intl's translations, antd's own
// components' language and direction, and dayjs's, all following the chosen
// language, as Umi's _LocaleContainer did (src/.umi/plugin-locale/locale.tsx).
//
// Story WFND.D4.DV.J4.A2: switching language changes the page's text without
// a reload.
import { taggedIt } from '@root/tests/taggedIt';
import { Empty } from 'antd';
import dayjs from 'dayjs';
import { useIntl } from 'react-intl';
import { afterEach, beforeEach, describe, expect } from 'vitest';
import { render } from 'vitest-browser-react';
import LocaleProvider from './LocaleProvider';
import { setLanguages, setLocale } from './locale';

// Most tests here prove this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WFND.D4.DV.J4.A2');

// A page with one translated word and one of antd's own components.
function APage() {
  const intl = useIntl();
  return (
    <>
      <p>{intl.formatMessage({ id: 'menu.welcome' })}</p>
      <Empty />
    </>
  );
}

// One of antd's elements on the page, found by its class.
function antdPart(container: HTMLElement, className: string) {
  return container.querySelector(`.${className}`) as HTMLElement;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  localStorage.clear();
});

describe('LocaleProvider', () => {
  it("gives the pages the chosen language's messages, and antd's own text in it", async () => {
    localStorage.setItem('locale', 'en-US');

    const screen = await render(
      <LocaleProvider>
        <APage />
      </LocaleProvider>,
    );

    await expect.element(screen.getByText('Welcome')).toBeVisible();
    // antd's Empty says "No data" in English (its picture has the same words
    // as its title, so the description is read).
    await expect
      .element(antdPart(screen.container, 'ant-empty-description'))
      .toHaveTextContent('No data');
  });

  it('switches everything in place when the language changes, dayjs included', async () => {
    localStorage.setItem('locale', 'en-US');
    const screen = await render(
      <LocaleProvider>
        <APage />
      </LocaleProvider>,
    );
    await expect.element(screen.getByText('Welcome')).toBeVisible();

    setLocale('zh-CN', false);

    await expect.element(screen.getByText('欢迎')).toBeVisible();
    // antd's Empty in Chinese.
    await expect
      .element(antdPart(screen.container, 'ant-empty-description'))
      .toHaveTextContent('暂无数据');
    expect(dayjs.locale()).toBe('zh-cn');
  });

  // Since plan 3's Step 2 the provider shows the languages handed in at
  // start-up (tests/setupTests.ts hands in the app's own, as
  // src/main/index.tsx does), never a list it imports. Its own story.
  describe('the languages it is handed', () => {
    const it = taggedIt('WMOD.D5.DV.J5.A2');

    it('shows their messages', async () => {
      localStorage.setItem('locale', 'en-US');
      const appLanguages = setLanguages({
        'en-US': {
          messages: { 'menu.welcome': 'Hello from a made-up list' },
          antd: {},
          dayjsLocale: 'en',
        },
      });
      try {
        const screen = await render(
          <LocaleProvider>
            <APage />
          </LocaleProvider>,
        );

        await expect
          .element(screen.getByText('Hello from a made-up list'))
          .toBeVisible();
      } finally {
        setLanguages(appLanguages);
      }
    });
  });

  it('turns antd right to left for Persian', async () => {
    localStorage.setItem('locale', 'fa-IR');

    const screen = await render(
      <LocaleProvider>
        <APage />
      </LocaleProvider>,
    );

    await expect
      .element(antdPart(screen.container, 'ant-empty'))
      .toHaveClass('ant-empty-rtl');
  });
});
