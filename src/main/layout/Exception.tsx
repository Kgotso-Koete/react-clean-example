// The 403 and 404 our layout shows in place of a page (plan 2, Step 4),
// ported from Umi's layout (src/.umi/plugin-layout/Exception.tsx).
//
// The address stays: a route the person may not open (marked `unaccessible`
// by the access rules) shows the 403, and an address no route matches shows
// the 404; otherwise the page itself shows. One change on purpose
// (Decision 12, WADM.D4.US.J4.A2): Umi's text was hard-coded in Chinese, 抱歉，
// 你无权访问该页面, whatever the language; ours comes from the selected
// language's messages, the same ones the /exception/403 and /exception/404
// pages show. (In this app the 404 branch is a fallback: config/routes.ts
// ends with a `/*` route that shows the 404 page.)
//
// The language is our own since plan 2's Step 6, and navigation React
// Router's since Step 7.
import { useIntl } from '@shared/i18n';
import { Button, Result } from 'antd';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';

type Props = {
  // The route matching the address, or undefined when none does.
  route?: { unaccessible?: boolean; [key: string]: any };
  children: ReactNode;
};

const Exception = ({ route, children }: Props) => {
  const intl = useIntl();
  const navigate = useNavigate();

  if (route && !route.unaccessible) return <>{children}</>;

  const forbidden = Boolean(route);
  return (
    <Result
      status={forbidden ? '403' : '404'}
      title={forbidden ? '403' : '404'}
      subTitle={intl.formatMessage({
        id: forbidden ? 'pages.403.subTitle' : 'pages.404.subTitle',
      })}
      extra={
        <Button type="primary" onClick={() => navigate('/')}>
          {intl.formatMessage({ id: 'pages.404.buttonText' })}
        </Button>
      }
    />
  );
};

export default Exception;
