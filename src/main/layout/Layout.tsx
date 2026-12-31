// Our layout around the pages (plan 2, Step 4; Decision 4): ProLayout with
// the menu built from the routes, the header and footer from upstream's
// settings in src/app.tsx, and the 403 and 404 in place of a page. Ported from
// Umi's layout plugin (src/.umi/plugin-layout/Layout.tsx), so the same
// component draws the same layout.
//
// What Umi's layout did that this one doesn't, because it never showed in
// this app: its own logo (upstream's settings give one, which replaced it),
// its default right-hand header (ProComponents 3 no longer reads
// `rightContentRender`) and its default menu-item links (upstream's settings
// give their own).
//
// The logged-in person, the access rules and the layout settings are our own
// since plan 2's Step 5 (Decision 5), the languages since Step 6, and the
// routing helpers React Router's since Step 7.
import { ProLayout, type ProLayoutProps } from '@ant-design/pro-components';
import { markAccess } from '@shared/access/markAccess';
import { useCurrentUser } from '@shared/auth/currentUser';
import { useIntl } from '@shared/i18n';
import { useLayoutSettings } from '@shared/layout/settings';
import Link from '@shared/router/Link';
import { type ReactNode, useMemo } from 'react';
import { matchRoutes, Outlet, useLocation, useNavigate } from 'react-router';
import access from '@/access';
import defaultSettings from '../../../config/defaultSettings';
import Exception from './Exception';
import { withIcons } from './icons';

// What upstream's settings function is given: the logged-in person and the
// layout settings (Decision 5), in place of Umi's initialState and
// setInitialState since plan 2's Step 5.
type LayoutInfo = ReturnType<typeof useLayoutSettings> & {
  currentUser?: API.CurrentUser;
};

// Upstream's layout settings (src/app.tsx's `layout` function): ProLayout's
// own props, plus `childrenRender`, which wraps the page, as Umi's
// RunTimeLayoutConfig typed them.
export type LayoutConfig = (info: LayoutInfo) => ProLayoutProps & {
  childrenRender?: (dom: ReactNode, props: any) => ReactNode;
  [key: string]: any;
};

type Props = {
  // The routes this layout wraps (withLayout gives them).
  routes: any[];
  settings: LayoutConfig;
};

const Layout = ({ routes, settings }: Props) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { formatMessage } = useIntl();
  const { currentUser } = useCurrentUser();
  const layoutSettings = settings({ ...useLayoutSettings(), currentUser });

  // The menu: the routes with their icons, under one root, each marked
  // `unaccessible` when upstream's access rules (src/access.ts) say no, which
  // hides it from the menu and shows the 403 on its page.
  const [route] = useMemo(
    () =>
      markAccess(
        [{ path: '/', children: withIcons(routes), routes: undefined }],
        access({ currentUser }),
      ),
    [routes, currentUser],
  );
  // The route matching the address, for the 403 and 404 in place.
  const matchedRoute = useMemo(
    () =>
      matchRoutes((route.children ?? []) as any[], location.pathname)?.pop?.()
        ?.route,
    [location.pathname, route],
  );

  // The same props in the same order as Umi's layout: its defaults first,
  // then upstream's settings, which win.
  return (
    <ProLayout
      route={route}
      location={location}
      title={defaultSettings.title || 'ant-design-pro'}
      // Umi's layout also passed navTheme="dark", which ProComponents 3 no
      // longer accepts; upstream's settings (navTheme: 'light') always
      // replaced it, so it's left out.
      siderWidth={256}
      onMenuHeaderClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        navigate('/');
      }}
      formatMessage={formatMessage}
      // config/config.ts's `layout.locale: true`: menu names are translated
      // through `menu.*` messages.
      menu={{ locale: true }}
      itemRender={(breadcrumbRoute, _, breadcrumbRoutes) => {
        const { breadcrumbName, title, path } = breadcrumbRoute as any;
        const label = title || breadcrumbName;
        const last = breadcrumbRoutes[breadcrumbRoutes.length - 1] as any;
        if (last && (last.path === path || last.linkPath === path)) {
          return <span>{label}</span>;
        }
        return <Link to={path}>{label}</Link>;
      }}
      // Umi's layout also passed `disableContentMargin`, which ProComponents 3
      // no longer has, so it's left out.
      fixSiderbar
      fixedHeader
      // Umi's layout spread upstream's whole settings into ProLayout,
      // childrenRender included, so this does too.
      {...(layoutSettings as ProLayoutProps)}
    >
      <Exception route={matchedRoute}>
        {layoutSettings.childrenRender ? (
          layoutSettings.childrenRender(<Outlet />, { routes })
        ) : (
          <Outlet />
        )}
      </Exception>
    </ProLayout>
  );
};

export default Layout;
