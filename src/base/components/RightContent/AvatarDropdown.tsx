import {
  LogoutOutlined,
  SettingOutlined,
  SkinOutlined,
} from '@ant-design/icons';
import { forgetCurrentUser, useCurrentUser } from '@shared/auth/currentUser';
import { loginPath } from '@shared/auth/loginPath';
import { logOut } from '@shared/auth/session';
import { useLayoutSettings } from '@shared/layout/settings';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import type { MenuProps } from 'antd';
import { Spin } from 'antd';
import React from 'react';
import { type NavigateFunction, useNavigate } from 'react-router';
import HeaderDropdown from '../HeaderDropdown';

type GlobalHeaderRightProps = {
  children?: React.ReactNode;
};

const menuItems: MenuProps['items'] = [
  {
    key: 'settings',
    icon: <SettingOutlined />,
    label: '个人设置',
  },
  {
    key: 'theme',
    icon: <SkinOutlined />,
    label: '主题设置',
  },
  {
    type: 'divider' as const,
  },
  {
    key: 'logout',
    icon: <LogoutOutlined />,
    label: '退出登录',
  },
];

// Since plan 2's Step 5 the person is forgotten here, after the API has
// logged them out, so the login check (src/platform/auth/RequireUser.tsx)
// can't fetch them back still logged in; until then Umi's initialState was
// cleared first, in onMenuClick. Since Step 7 it's given React Router's
// `navigate`, in place of Umi's `history`.
const loginOut = async (
  queryClient: QueryClient,
  navigate: NavigateFunction,
) => {
  try {
    // Through the app's session since plan 4's Step 5 (P4-AD8): the
    // backend's log-out once a module provides it, upstream's fake one until
    // then.
    await logOut();
  } catch {
    // Local logout has already cleared user state; redirect should still proceed.
  }
  forgetCurrentUser(queryClient);
  const { search, pathname } = window.location;
  const urlParams = new URL(window.location.href).searchParams;
  const searchParams = new URLSearchParams({
    redirect: pathname + search,
  });
  const redirect = urlParams.get('redirect');
  if (window.location.pathname !== loginPath() && !redirect) {
    navigate(
      { pathname: loginPath(), search: searchParams.toString() },
      { replace: true },
    );
  }
};

export const AvatarDropdown: React.FC<GlobalHeaderRightProps> = ({
  children,
}) => {
  // The person and the layout settings, from Umi's initialState until plan
  // 2's Step 5 (Decision 5).
  const queryClient = useQueryClient();
  const { currentUser } = useCurrentUser();
  const { setDrawerOpen } = useLayoutSettings();
  const navigate = useNavigate();

  const onMenuClick: MenuProps['onClick'] = (event) => {
    const { key } = event;
    if (key === 'logout') {
      loginOut(queryClient, navigate);
      return;
    }
    if (key === 'theme') {
      setDrawerOpen(true);
      return;
    }
    navigate(`/account/${key}`);
  };

  if (!currentUser) {
    return <Spin size="small" />;
  }

  return (
    <HeaderDropdown
      placement="bottomRight"
      menu={{
        selectedKeys: [],
        onClick: onMenuClick,
        items: menuItems,
      }}
      arrow
    >
      {children}
    </HeaderDropdown>
  );
};
