// The menu's icons (plan 2, Step 4; Decision 4).
//
// config/routes.ts names each menu icon as a word, such as 'dashboard'. Umi's
// layout turned each into an icon at start-up: the word with its first letter
// capitalised, then that name or the name plus "Outlined"
// (src/.umi/plugin-layout/runtime.tsx). Umi imported only the icons the
// routes name, from its own copy of @ant-design/icons (4.8.3); these are the
// same icons, from the app's own @ant-design/icons, since nothing of Umi
// stays (the screenshot comparison in Step 7 shows any difference).
import {
  AppstoreOutlined,
  BarChartOutlined,
  BugOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  CreditCardOutlined,
  CrownOutlined,
  DashboardOutlined,
  DesktopOutlined,
  FormOutlined,
  HomeOutlined,
  IdcardOutlined,
  MonitorOutlined,
  OrderedListOutlined,
  ProfileOutlined,
  ProjectOutlined,
  ReadOutlined,
  RobotOutlined,
  SettingOutlined,
  StopOutlined,
  TableOutlined,
  UnorderedListOutlined,
  UserAddOutlined,
  UserOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import { type ComponentType, createElement } from 'react';

// The icons config/routes.ts names, by component name: the list Umi's layout
// generated (src/.umi/plugin-layout/icons.tsx). A route naming a new icon
// adds it here; icons.test.ts says which one is missing.
const ICONS: Record<string, ComponentType> = {
  AppstoreOutlined,
  BarChartOutlined,
  BugOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  CreditCardOutlined,
  CrownOutlined,
  DashboardOutlined,
  DesktopOutlined,
  FormOutlined,
  HomeOutlined,
  IdcardOutlined,
  MonitorOutlined,
  OrderedListOutlined,
  ProfileOutlined,
  ProjectOutlined,
  ReadOutlined,
  RobotOutlined,
  SettingOutlined,
  StopOutlined,
  TableOutlined,
  UnorderedListOutlined,
  UserAddOutlined,
  UserOutlined,
  WarningOutlined,
};

// 'dashboard' → 'Dashboard', 'credit-card' → 'CreditCard'.
function componentName(name: string) {
  return name
    .replace(name[0], name[0].toUpperCase())
    .replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
}

// The icon a route's `icon` word names, or undefined if there's none.
export function iconFor(name: string) {
  const base = componentName(name);
  const icon = ICONS[base] ?? ICONS[`${base}Outlined`];
  return icon ? createElement(icon) : undefined;
}

type Route = {
  icon?: unknown;
  children?: Route[];
  routes?: Route[];
  [key: string]: any;
};

// A copy of the routes with each `icon` word swapped for its icon, at every
// depth, for the menu, as Umi's layout did before drawing it. An icon that is
// already an element, or a word with no icon, is left as it is.
//
// Umi's routes carry each sub-list as both `children` and `routes`, and
// ProLayout's menu reads `children` first, so the copy keeps both, as one
// list.
export function withIcons<R extends Route>(routes: R[]): R[] {
  return routes.map((route) => {
    const icon =
      typeof route.icon === 'string'
        ? (iconFor(route.icon) ?? route.icon)
        : route.icon;
    const sub = route.children ?? route.routes;
    const subWithIcons = sub && withIcons(sub);
    return {
      ...route,
      icon,
      ...(route.children && { children: subWithIcons }),
      ...(route.routes && { routes: subWithIcons }),
    };
  });
}
