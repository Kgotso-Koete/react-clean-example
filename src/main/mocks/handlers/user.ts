// The fake API's login, the logged-in person and its error addresses
// (plan 2, Step 2), rewritten from upstream's mock/user.ts and mock/route.ts
// with the same answers. The two accounts: admin / ant.design and
// user / ant.design.
//
// One change on purpose (Decision 21): who is logged in is remembered in this
// browser's localStorage, not in a server's memory, so each browser has its
// own login and keeps it across page loads. Upstream also logged everyone in
// as admin on its own preview site (ANT_DESIGN_PRO_ONLY_DO_NOT_USE_IN_YOUR_PRODUCTION);
// that site isn't ours, so that switch isn't carried over.
import { api } from '@shared/mocks/api';
import { defaultUser } from '@shared/mocks/data';
import { recall, remember } from '@shared/mocks/memory';
import { delay, HttpResponse } from 'msw';

// Who is logged in: 'admin', 'user', 'guest' after a failed login, or ''
// when nobody is.
const getAccess = () => recall('access', () => '');
const setAccess = (access: string) => remember('access', access);

type LoginBody = { username?: string; password?: string; type?: string };

export const userHandlers = [
  api.get('/api/currentUser', () => {
    if (!getAccess()) {
      return HttpResponse.json(
        {
          data: { isLogin: false },
          errorCode: '401',
          errorMessage: '请先登录！',
          success: true,
        },
        { status: 401 },
      );
    }
    return HttpResponse.json({
      success: true,
      data: { ...defaultUser, access: getAccess() },
    });
  }),

  api.get('/api/users', () =>
    HttpResponse.json([
      {
        key: '1',
        name: 'John Brown',
        age: 32,
        address: 'New York No. 1 Lake Park',
      },
      {
        key: '2',
        name: 'Jim Green',
        age: 42,
        address: 'London No. 1 Lake Park',
      },
      {
        key: '3',
        name: 'Joe Black',
        age: 32,
        address: 'Sidney No. 1 Lake Park',
      },
    ]),
  ),

  api.post('/api/login/account', async ({ request }) => {
    const { password, username, type } = (await request.json()) as LoginBody;
    // Upstream's fake login takes 2 seconds, as a real one might.
    await delay(2000);
    // Remembers who is now logged in, and answers with the login's result.
    const logInAs = (access: string, status: 'ok' | 'error') => {
      setAccess(access);
      return HttpResponse.json({ status, type, currentAuthority: access });
    };
    if (password === 'ant.design' && username === 'admin') {
      return logInAs('admin', 'ok');
    }
    if (password === 'ant.design' && username === 'user') {
      return logInAs('user', 'ok');
    }
    // Upstream lets any mobile login in, as admin.
    if (type === 'mobile') {
      return logInAs('admin', 'ok');
    }
    return logInAs('guest', 'error');
  }),

  api.post('/api/login/outLogin', () => {
    setAccess('');
    return HttpResponse.json({ data: {}, success: true });
  }),

  api.get('/api/login/captcha', async () => {
    await delay(2000);
    return HttpResponse.json('captcha-xxx');
  }),

  // Addresses that always fail, to try the app's error handling by hand.
  api.get('/api/500', () =>
    HttpResponse.json(
      {
        timestamp: 1513932555104,
        status: 500,
        error: 'error',
        message: 'error',
        path: '/base/category/list',
      },
      { status: 500 },
    ),
  ),
  api.get('/api/404', () =>
    HttpResponse.json(
      {
        timestamp: 1513932643431,
        status: 404,
        error: 'Not Found',
        message: 'No message available',
        path: '/base/category/list/2121212',
      },
      { status: 404 },
    ),
  ),
  api.get('/api/403', () =>
    HttpResponse.json(
      {
        timestamp: 1513932555104,
        status: 403,
        error: 'Forbidden',
        message: 'Forbidden',
        path: '/base/category/list',
      },
      { status: 403 },
    ),
  ),
  api.get('/api/401', () =>
    HttpResponse.json(
      {
        timestamp: 1513932555104,
        status: 401,
        error: 'Unauthorized',
        message: 'Unauthorized',
        path: '/base/category/list',
      },
      { status: 401 },
    ),
  ),

  // Which roles may open which page (mock/route.ts). Upstream gave no method,
  // which Umi's fake API answers for any method.
  api.all('/api/auth_routes', () =>
    HttpResponse.json({
      '/form/advanced-form': { authority: ['admin', 'user'] },
    }),
  ),
];
