import { SettingDrawer } from '@ant-design/pro-components';
import { QueryClientProvider } from '@tanstack/react-query';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import React from 'react';

// Initialize dayjs plugins globally
dayjs.extend(relativeTime);

import {
  AvatarDropdown,
  DocLink,
  ErrorBoundary,
  Footer,
  LangDropdown,
  OfflineBanner,
  VersionDropdown,
} from '@/components';
import RequireUser from '@/platform/auth/RequireUser';
import { withUserCheck } from '@/platform/auth/withUserCheck';
import { LocaleProvider } from '@/platform/i18n';
import Layout, { type LayoutConfig } from '@/platform/layout/Layout';
import { LayoutSettingsProvider } from '@/platform/layout/settings';
import { withLayout } from '@/platform/layout/withLayout';
import { isMockingEnabled } from '@/platform/mocks/enabled';
import { queryClient } from '@/platform/queryClient';
import Link from '@/platform/router/Link';

// Umi's getInitialState was here until plan 2's Step 5: it fetched the
// logged-in person at start-up (except on the login and register pages) and
// sent a logged-out visit to the login page, and held the layout settings.
// Since then the person is a TanStack Query query
// (src/platform/auth/currentUser.ts), the login rule is in one place
// (src/platform/auth/RequireUser.tsx, with loginPath.ts), and the settings
// are a context (src/platform/layout/settings.tsx), Decision 5.

// ProLayout 支持的api https://procomponents.ant.design/components/layout
// Read by our layout (src/platform/layout/Layout.tsx) since plan 2's Step 4,
// through patchClientRoutes below, as Umi's layout read it before. No longer
// exported: with Umi's layout plugin off, Umi refuses an export named
// `layout` from this file ("register failed, invalid key layout",
// node_modules/umi/client/client/plugin.js, line 30).
// Since plan 2's Step 5 it's given the logged-in person and the layout
// settings in place of Umi's initialState and setInitialState.
const layout: LayoutConfig = ({
  currentUser,
  settings,
  setSettings,
  drawerOpen,
  setDrawerOpen,
}) => {
  return {
    menuItemRender: (item, dom) => {
      if (item.path) {
        // Umi's `prefetch` (load the page when the link is hovered) went
        // with Umi in plan 2's Step 7: React Router offers it only in its
        // framework mode, so a page now loads when it's first opened.
        return <Link to={item.path}>{dom}</Link>;
      }
      return dom;
    },
    actionsRender: () => {
      // `locale: false` opts out of the language switcher. ProLayout's own
      // `locale` prop is a locale string, so narrow to the boolean toggle here.
      const localeEnabled =
        (settings as { locale?: boolean })?.locale !== false;
      return [
        <DocLink key="doc" />,
        <VersionDropdown key="version" />,
        localeEnabled && <LangDropdown key="lang" />,
      ].filter(Boolean);
    },
    avatarProps: {
      src: currentUser?.avatar,
      title: 'ProUser',
      render: (_, avatarChildren) => (
        <AvatarDropdown>{avatarChildren}</AvatarDropdown>
      ),
    },
    // waterMarkProps: {
    //   content: initialState?.currentUser?.name,
    // },
    footerRender: () => <Footer />,
    // Upstream's onPageChange sent a logged-out person to the login page
    // whenever the page changed; since plan 2's Step 5 that rule is in one
    // place, src/platform/auth/RequireUser.tsx, which sees every change of
    // address.
    bgLayoutImgList: [
      {
        src: 'https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/D2LWSqNny4sAAAAAAAAAAAAAFl94AQBr',
        left: 85,
        bottom: 100,
        height: '303px',
      },
      {
        src: 'https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/C2TWRpJpiC0AAAAAAAAAAAAAFl94AQBr',
        bottom: -68,
        right: -45,
        height: '303px',
      },
      {
        src: 'https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/F6vSTbj8KpYAAAAAAAAAAAAAFl94AQBr',
        bottom: 0,
        left: 0,
        width: '331px',
      },
    ],
    // Upstream's development-only menu link, "OpenAPI 文档", went to Umi's
    // OpenAPI plugin page (/umi/plugin/openapi), which plan 2's Step 3
    // switched off; it led nowhere, so it went with it in Step 4.
    // Replace ProLayout's default ErrorBoundary with our offline-aware version,
    // so chunk load errors show friendly messages instead of "Something went wrong."
    ErrorBoundary,
    menuHeaderRender: undefined,
    // 自定义 403 页面
    // unAccessible: <div>unAccessible</div>,
    // 增加一个 loading 的状态
    childrenRender: (children) => {
      // if (initialState?.loading) return <PageLoading />;
      return (
        <>
          {children}
          <SettingDrawer
            disableUrlParams
            enableDarkTheme
            collapse={drawerOpen}
            onCollapseChange={setDrawerOpen}
            settings={settings}
            onSettingChange={setSettings}
          />
        </>
      );
    },
    ...settings,
  };
};

/**
 * Puts our layout around every route not marked `layout: false`, as Umi's
 * layout plugin did when the app was built (plan 2, Step 4; Decision 23).
 * Umi hands over its routes just before the first render; withLayout's list
 * replaces them in the same array, which is the one Umi then draws
 * (node_modules/@umijs/renderer-react/dist/browser.js, line 97).
 */
export function patchClientRoutes({ routes }: { routes: any[] }) {
  const wrapped = withLayout(routes, (inside) => (
    <Layout routes={inside} settings={layout} />
  ));
  // Since plan 2's Step 5, every route also sits under the login check, so a
  // logged-out visit to any address but the open ones goes to the login
  // page, as Umi's start-up did (src/platform/auth/RequireUser.tsx).
  routes.splice(0, routes.length, ...withUserCheck(wrapped, <RequireUser />));
}

// Umi's `request` settings (its baseURL and upstream's error handling) were
// here until plan 2's Step 3. Our own `request`, src/platform/request.ts,
// holds both now, with the API's address from the API_URL setting
// (Decision 22) in place of ant-design's demo API.

/**
 * Starts the fake API (MSW) before the app's first render, so the app's first
 * request is already answered by it (plan 2, Step 2; Decision 8). Only in
 * development, never in a production build (isMockingEnabled), and MSW is
 * loaded only then. Umi calls this with its own render, which runs the app
 * (node_modules/@umijs/preset-umi/templates/umi.tpl, its `render` key).
 */
export async function render(oldRender: () => void) {
  if (
    isMockingEnabled({
      NODE_ENV: process.env.NODE_ENV,
      MOCK: process.env.MOCK,
    })
  ) {
    const { startFakeApi } = await import('@/platform/mocks/browser');
    await startFakeApi();
  }
  oldRender();
}

// Since plan 2's Step 5 it also gives every page our TanStack Query client,
// in place of Umi's react-query plugin, and the layout settings; since
// Step 6, their language, in place of Umi's language plugin.
export function rootContainer(container: React.ReactNode) {
  return (
    <QueryClientProvider client={queryClient}>
      <LocaleProvider>
        <LayoutSettingsProvider>
          <OfflineBanner />
          <ErrorBoundary>{container}</ErrorBoundary>
        </LayoutSettingsProvider>
      </LocaleProvider>
    </QueryClientProvider>
  );
}
