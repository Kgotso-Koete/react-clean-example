// Our own `request` (plan 2, Step 3; Decision 6): the one way every screen
// calls the API, replacing the `request` Umi's plugin made
// (src/.umi/plugin-request/request.ts).
//
// It keeps Umi's call shape, so the services that call it change only their
// import line: `request<T>(url, options)` resolves with the response's body
// (not axios's whole response), and a body saying `success: false` is
// treated as an error. Only what this app uses is rebuilt: `skipErrorHandler`
// (src/app.tsx asks for the logged-in user with it). Umi's `getResponse`,
// per-call interceptors and `useRequest` are used nowhere, so they're gone.
//
// The error handling (errorThrower, errorHandler, requestInterceptor) is
// upstream's src/requestErrorConfig.ts, moved here unchanged; its Chinese
// comments are the original author's.
import { message, notification } from 'antd';
import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
// Only the translations, not the language components: this file has none.
import { getIntl } from './i18n/locale';

// ---------------------------------------------------------------------------
// Where the API is (Decisions 18 and 22)
// ---------------------------------------------------------------------------

// The backend's own address on the developer's machine (its UVICORN_PORT,
// 8000). A deployment sets API_URL to the backend's real address.
const DEFAULT_API_URL = 'http://localhost:8000';

// The API's address: API_URL when it's set, otherwise the backend's local
// address. A production build made without API_URL therefore calls the
// visitor's own machine, where nothing answers: it looks broken, but sends
// nothing to anyone else (Decision 22).
export function apiUrlFrom({ API_URL }: { API_URL?: string }) {
  return API_URL || DEFAULT_API_URL;
}

// ---------------------------------------------------------------------------
// Error handling, moved from upstream's src/requestErrorConfig.ts
// ---------------------------------------------------------------------------

// 错误处理方案： 错误类型
enum ErrorShowType {
  SILENT = 0,
  WARN_MESSAGE = 1,
  ERROR_MESSAGE = 2,
  NOTIFICATION = 3,
  REDIRECT = 9,
}
// 与后端约定的响应数据格式
interface ResponseStructure {
  success: boolean;
  data: unknown;
  errorCode?: number;
  errorMessage?: string;
  showType?: ErrorShowType;
}

// The options a call can pass: axios's own, plus Umi's `skipErrorHandler`,
// which hands every error back to the caller without showing a message.
export type RequestOptions = AxiosRequestConfig & {
  skipErrorHandler?: boolean;
  [key: string]: any;
};

// 错误抛出: a body that says `success: false` becomes an error.
export function errorThrower(res: unknown) {
  const { success, data, errorCode, errorMessage, showType } =
    res as ResponseStructure;
  if (!success) {
    const error: any = new Error(errorMessage);
    error.name = 'BizError';
    error.info = { errorCode, errorMessage, showType, data };
    throw error; // 抛出自制的错误
  }
}

// 错误接收及处理: shows an error to the person, the way its body asks.
export function errorHandler(error: any, opts: any) {
  if (opts?.skipErrorHandler) throw error;
  // 我们的 errorThrower 抛出的错误。
  if (error.name === 'BizError') {
    const errorInfo: ResponseStructure | undefined = error.info;
    if (errorInfo) {
      const { errorMessage, errorCode } = errorInfo;
      switch (errorInfo.showType) {
        case ErrorShowType.SILENT:
          // do nothing
          break;
        case ErrorShowType.WARN_MESSAGE:
          message.warning(errorMessage);
          break;
        case ErrorShowType.ERROR_MESSAGE:
          message.error(errorMessage);
          break;
        case ErrorShowType.NOTIFICATION:
          notification.open({
            title: errorCode,
            description: errorMessage,
          });
          break;
        case ErrorShowType.REDIRECT:
          window.location.href = '/user/login';
          break;
        default:
          message.error(errorMessage);
      }
    }
  } else if (error.response) {
    // Axios 的错误
    // 请求成功发出且服务器也响应了状态码，但状态代码超出了 2xx 的范围
    message.error(`Response status:${error.response.status}`);
  } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
    message.error(
      getIntl().formatMessage({
        id: 'app.request.offline',
        defaultMessage:
          'Network unavailable. Please check your connection and try again.',
      }),
    );
  } else if (error.request) {
    message.error('None response! Please retry.');
  } else {
    message.error('Request error, please retry.');
  }
}

// 请求拦截器: runs before every request. Upstream's placeholder; plans 4 to 7
// add the backend's CSRF token here, in one place (WSEC.D2.AT.J2.A1).
export function requestInterceptor(config: InternalAxiosRequestConfig) {
  // 拦截请求配置，进行个性化处理。
  // 示例：为请求附加 token（按需启用）
  // const token = localStorage.getItem('token');
  // if (token) {
  //   config.headers = { ...config.headers, Authorization: `Bearer ${token}` };
  // }
  return config;
}

// ---------------------------------------------------------------------------
// The client
// ---------------------------------------------------------------------------

// One axios client for the whole app, made on first use.
let client: AxiosInstance | undefined;

function getClient() {
  if (client) return client;
  client = axios.create({
    // API_URL reaches the browser through vite.config.ts's `define` (Umi's
    // config/config.ts until plan 2's Step 7).
    baseURL: apiUrlFrom({ API_URL: process.env.API_URL }),
    // The browser sends the backend's session cookie with every request,
    // even though the API sits at another address (Decision 18).
    withCredentials: true,
  });
  client.interceptors.request.use(requestInterceptor);
  // 当响应的数据 success 是 false 的时候，抛出 error 以供 errorHandler 处理。
  client.interceptors.response.use((response) => {
    if (response.data?.success === false) errorThrower(response.data);
    return response;
  });
  return client;
}

// Calls the API and resolves with the response's body. On an error, shows it
// to the person (unless `skipErrorHandler`), then rejects with it.
export async function request<T = any>(
  url: string,
  options: RequestOptions = { method: 'GET' },
): Promise<T> {
  try {
    const response = await getClient().request<T>({ ...options, url });
    return response.data;
  } catch (error) {
    // With skipErrorHandler, errorHandler throws the error straight back.
    errorHandler(error, options);
    throw error;
  }
}
