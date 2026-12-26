// antd around the whole app (plan 2, Step 7), as Umi's antd plugin did with
// config/config.ts's `antd` settings (src/.umi/plugin-antd/runtime.tsx):
// filled inputs and upstream's font for every component, set for antd's
// static message and notification calls too (ConfigProvider.config), and
// antd's App, which gives pages App.useApp() for messages and modals.
//
// antd: https://ant.design/components/config-provider and
// https://ant.design/components/app
import { App, ConfigProvider, type ThemeConfig } from 'antd';
import type { ReactNode } from 'react';

const theme: ThemeConfig = {
  token: { fontFamily: 'AlibabaSans, sans-serif' },
};

ConfigProvider.config({ theme });

// Outside everything else, as Umi's `rootContainer` from this plugin was.
export function AntdProvider({ children }: { children: ReactNode }) {
  return (
    <ConfigProvider variant="filled" theme={theme}>
      {children}
    </ConfigProvider>
  );
}

// Right around the routes, as Umi's `innerProvider` from this plugin was.
export function AntdApp({ children }: { children: ReactNode }) {
  return <App>{children}</App>;
}
