// The app's start (plan 2, Step 7; Decisions 1 and 2), in place of Umi's
// generated src/.umi/umi.ts. It does what Umi did, in the same order:
//
// 1. loads the global styles and src/base/global.tsx, and sets up dayjs;
// 2. turns config/routes.ts into React Router's routes, each page loading
//    on its first visit with src/base/loading.tsx while it loads (fromConfig);
// 3. calls src/base/app.tsx's three hooks as Umi called them: `render`, which
//    starts the fake API before the first draw; `patchClientRoutes`, which
//    puts our layout and the login check around the routes; and
//    `rootContainer`, which gives every page its providers, inside antd's
//    (./antd.tsx).
//
// React Router's data mode: https://reactrouter.com/start/data/routing
//
// Since plan 3's Steps 1 and 2 (its Decisions 3 to 5), upstream's files are
// in src/base/ (the `@/` shortcut), our shared code in src/shared/
// (`@shared/`), and this file sits in src/main/, the unit that puts the app
// together: it may import every other unit, and nothing imports it.
import '@/global.less';
import '@/global.tsx';
import '@root/tailwind.css';
import './dayjs';
import routes from '@root/config/routes';
import {
  forgetCurrentUser,
  setCurrentUserFetcher,
} from '@shared/auth/currentUser';
import {
  addOpenPaths,
  LOGIN_PATH,
  loginRedirect,
  setLoginPath,
} from '@shared/auth/loginPath';
import { setLogOut, setSessionEndedHandler } from '@shared/auth/session';
import { setLanguages } from '@shared/i18n/locale';
import { queryClient } from '@shared/queryClient';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { patchClientRoutes, render, rootContainer } from '@/app';
import Loading from '@/loading';
import {
  outLogin,
  currentUser as queryCurrentUser,
} from '@/services/ant-design-pro/api';
import { AntdApp, AntdProvider } from './antd';
import { alwaysKept, homeRoute } from './demoPages';
import { localeInfo } from './i18n/messages';
import { registered } from './registered';
import { mergeMessages } from './registry';
import { fromConfig, type PageModules } from './router/fromConfig';

// What the shared code is handed at start-up, since it never imports the
// app's own pieces (plan 3, Step 2): the app's languages, with every listed
// module's translations added (Step 5), and who fetches the logged-in person
// (upstream's `currentUser()`, without its own error message, since a 401
// just means nobody is logged in).
setLanguages(mergeMessages(localeInfo, registered.messages));
// The modules' pages a visitor may open without logging in (plan 4, Step 4).
addOpenPaths(
  registered.routes.filter((route) => route.open).map((route) => route.path),
);
// The app's session (plan 4, Step 5; P4-AD1): the one a listed module
// provides (the accounts module's, the backend's own login and profile), or,
// with none, upstream's fake login: its `currentUser()`, its log-out, and its
// login page.
const session = registered.session ?? {
  currentUser: async () =>
    (await queryCurrentUser({ skipErrorHandler: true })).data,
  logOut: async () => {
    await outLogin({ skipErrorHandler: true });
  },
  loginPath: LOGIN_PATH,
};
setCurrentUserFetcher(session.currentUser);
setLogOut(session.logOut);
setLoginPath(session.loginPath);
// A 401 while someone is logged in: their session has ended (plan 4, Step 6;
// P4-AD6; WACC.D1.US.J1.A2). They're forgotten and sent to the login page,
// told so (`ended=1`), remembering the page they were on. A 401 while nobody
// is logged in (the first "who is it?") means nothing more.
setSessionEndedHandler(() => {
  if (!queryClient.getQueryData(['currentUser'])) return;
  forgetCurrentUser(queryClient);
  window.location.assign(`${loginRedirect(window.location)}&ended=1`);
});

// Every page in src/base/pages/, which Vite loads only when it's first visited.
const pages = import.meta.glob('/src/base/pages/**/*.tsx') as PageModules;

// The app's routes (plan 3, Steps 5 and 6): upstream's that always stay (the
// login page and the not-found pages, from config/routes.ts, never edited),
// where `/` leads when no entry says, then every listed entry's, in the
// list's order, which is the menu's: upstream's demo pages first (unless
// DISPLAY_DEMO_PAGES=false left them out), then the modules. withLayout puts
// every route not marked `layout: false` inside the layout.
const allRoutes = [
  ...alwaysKept(routes),
  ...homeRoute(registered.routes),
  ...registered.routes,
];

const appRoutes = fromConfig(allRoutes, pages, <Loading />);
patchClientRoutes({ routes: appRoutes });
const router = createBrowserRouter(appRoutes);

render(() => {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <AntdProvider>
      {rootContainer(
        <AntdApp>
          <RouterProvider router={router} />
        </AntdApp>,
      )}
    </AntdProvider>,
  );
});
