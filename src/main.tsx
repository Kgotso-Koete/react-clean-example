// The app's start (plan 2, Step 7; Decisions 1 and 2), in place of Umi's
// generated src/.umi/umi.ts. It does what Umi did, in the same order:
//
// 1. loads the global styles and src/global.tsx, and sets up dayjs;
// 2. turns config/routes.ts into React Router's routes, each page loading
//    on its first visit with src/loading.tsx while it loads (fromConfig);
// 3. calls src/app.tsx's three hooks as Umi called them: `render`, which
//    starts the fake API before the first draw; `patchClientRoutes`, which
//    puts our layout and the login check around the routes; and
//    `rootContainer`, which gives every page its providers, inside antd's
//    (src/platform/antd.tsx).
//
// React Router's data mode: https://reactrouter.com/start/data/routing
import './global.less';
import './global.tsx';
import '../tailwind.css';
import './platform/dayjs';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import routes from '../config/routes';
import { patchClientRoutes, render, rootContainer } from './app';
import Loading from './loading';
import { AntdApp, AntdProvider } from './platform/antd';
import { fromConfig, type PageModules } from './platform/router/fromConfig';

// Every page in src/pages/, which Vite loads only when it's first visited.
const pages = import.meta.glob('/src/pages/**/*.tsx') as PageModules;

const appRoutes = fromConfig(routes, pages, <Loading />);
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
