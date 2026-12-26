// Unit tests (FU) for our own `request` (plan 2, Step 3; Decisions 6, 18 and
// 22), the axios client that replaces Umi's.
//
// Groundwork, not a user story: every screen's call to the API goes through
// it. It prepares WSEC.D2.AT.J2.A4 (the app reaches the API at its own
// address, with credentials) and WACC.D3.US.J4.A1 (every error shown
// readably), whose screens come in plans 4 to 7.
//
// The first three groups are upstream's 16 tests from
// src/requestErrorConfig.test.ts, moved here with the error handling, and
// unchanged in what they expect; only how they reach the handlers changed.
// The last two groups are new.
import { message, notification } from 'antd';
import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  apiUrlFrom,
  errorHandler,
  errorThrower,
  request,
  requestInterceptor,
} from './request';

vi.mock('antd', () => ({
  message: {
    warning: vi.fn(),
    error: vi.fn(),
  },
  notification: {
    open: vi.fn(),
  },
}));

// The offline message is translated through our languages (plan 2, Step 6);
// here it stays in the code's own default wording.
vi.mock('./i18n/locale', () => ({
  getIntl: vi.fn(() => ({
    formatMessage: vi.fn(({ defaultMessage }) => defaultMessage),
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('errorThrower', () => {
  it('should throw error when success is false', () => {
    const response = {
      success: false,
      data: null,
      errorCode: 400,
      errorMessage: 'Bad Request',
      showType: 2,
    };

    expect(() => {
      errorThrower(response);
    }).toThrow('Bad Request');
  });

  it('should not throw error when success is true', () => {
    const response = {
      success: true,
      data: { id: 1 },
    };

    expect(() => {
      errorThrower(response);
    }).not.toThrow();
  });

  it('should throw BizError with correct info', () => {
    const response = {
      success: false,
      data: { detail: 'more info' },
      errorCode: 403,
      errorMessage: 'Forbidden',
      showType: 3,
    };

    expect.assertions(5);
    try {
      errorThrower(response);
    } catch (error: any) {
      expect(error.name).toBe('BizError');
      expect(error.info.errorCode).toBe(403);
      expect(error.info.errorMessage).toBe('Forbidden');
      expect(error.info.showType).toBe(3);
      expect(error.info.data).toEqual({ detail: 'more info' });
    }
  });
});

describe('errorHandler', () => {
  it('should rethrow error when skipErrorHandler is true', () => {
    const error = new Error('Test error');
    const opts = { skipErrorHandler: true };

    expect(() => {
      errorHandler(error, opts);
    }).toThrow('Test error');
  });

  it('should handle SILENT showType', () => {
    const error: any = new Error('Silent error');
    error.name = 'BizError';
    error.info = {
      errorCode: 1001,
      errorMessage: 'Silent error',
      showType: 0,
    };

    errorHandler(error, {});

    expect(message.warning).not.toHaveBeenCalled();
    expect(message.error).not.toHaveBeenCalled();
    expect(notification.open).not.toHaveBeenCalled();
  });

  it('should handle WARN_MESSAGE showType', () => {
    const error: any = new Error('Warning');
    error.name = 'BizError';
    error.info = {
      errorCode: 1002,
      errorMessage: 'This is a warning',
      showType: 1,
    };

    errorHandler(error, {});

    expect(message.warning).toHaveBeenCalledWith('This is a warning');
  });

  it('should handle ERROR_MESSAGE showType', () => {
    const error: any = new Error('Error message');
    error.name = 'BizError';
    error.info = {
      errorCode: 1003,
      errorMessage: 'This is an error',
      showType: 2,
    };

    errorHandler(error, {});

    expect(message.error).toHaveBeenCalledWith('This is an error');
  });

  it('should handle NOTIFICATION showType', () => {
    const error: any = new Error('Notification');
    error.name = 'BizError';
    error.info = {
      errorCode: 1004,
      errorMessage: 'This is a notification',
      showType: 3,
    };

    errorHandler(error, {});

    expect(notification.open).toHaveBeenCalledWith({
      title: 1004,
      description: 'This is a notification',
    });
  });

  it('should handle REDIRECT showType', () => {
    const error: any = new Error('Redirect');
    error.name = 'BizError';
    error.info = {
      errorCode: 401,
      errorMessage: 'Unauthorized',
      showType: 9,
    };

    errorHandler(error, {});
    // cancel the real navigation triggered by REDIRECT before it tears down the test page
    window.stop();

    // REDIRECT 分支不应触发任何消息/通知提示
    expect(message.warning).not.toHaveBeenCalled();
    expect(message.error).not.toHaveBeenCalled();
    expect(notification.open).not.toHaveBeenCalled();
  });

  it('should handle default case for unknown showType', () => {
    const error: any = new Error('Unknown type');
    error.name = 'BizError';
    error.info = {
      errorCode: 1005,
      errorMessage: 'Unknown error type',
      showType: 99,
    };

    errorHandler(error, {});

    expect(message.error).toHaveBeenCalledWith('Unknown error type');
  });

  it('should handle axios response error', () => {
    const error: any = new Error('Axios error');
    error.response = {
      status: 500,
      data: {},
    };

    errorHandler(error, {});

    expect(message.error).toHaveBeenCalledWith('Response status:500');
  });

  it('should handle offline error', () => {
    const error: any = new Error('Network error');
    error.request = {};

    const originalOnLine = navigator.onLine;
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: false,
    });

    try {
      errorHandler(error, {});

      expect(message.error).toHaveBeenCalledWith(
        'Network unavailable. Please check your connection and try again.',
      );
    } finally {
      Object.defineProperty(navigator, 'onLine', {
        writable: true,
        value: originalOnLine,
      });
    }
  });

  it('should handle request error with no response', () => {
    const error: any = new Error('Request error');
    error.request = {};

    errorHandler(error, {});

    expect(message.error).toHaveBeenCalledWith('None response! Please retry.');
  });

  it('should handle generic error', () => {
    const error: any = new Error('Generic error');

    errorHandler(error, {});

    expect(message.error).toHaveBeenCalledWith('Request error, please retry.');
  });
});

describe('requestInterceptor', () => {
  // Upstream's placeholder for adding a header to every request; plans 4 to
  // 7 add the backend's CSRF token here.
  const interceptor = requestInterceptor as unknown as (config: {
    url?: string;
    method?: string;
  }) => { url?: string };

  it('should pass through config without modification', () => {
    const config = {
      url: 'https://api.example.com/users',
      method: 'GET',
    };

    const result = interceptor(config);

    // Token attachment is intentionally commented out in the source;
    // interceptor currently returns config as-is
    expect(result.url).toBe('https://api.example.com/users');
  });

  it('should handle URL without config', () => {
    const config = {};

    const result = interceptor(config);

    expect(result.url).toBeUndefined();
  });
});

// A stand-in for the network: axios hands each request to its adapter, so a
// test's adapter sees exactly what would be sent, and answers with `body`.
function fakeNetwork(body: unknown) {
  const sent: InternalAxiosRequestConfig[] = [];
  const adapter: AxiosAdapter = async (config) => {
    sent.push(config);
    return { data: body, status: 200, statusText: 'OK', headers: {}, config };
  };
  return { adapter, sent };
}

describe('request', () => {
  it("sends to the API's address, with the browser's credentials (Decisions 18 and 22)", async () => {
    const { adapter, sent } = fakeNetwork({ success: true, data: {} });

    await request('/api/currentUser', { method: 'GET', adapter });

    // No API_URL is set for the unit tests, so the default applies.
    expect(sent[0].baseURL).toBe('http://localhost:8000');
    expect(sent[0].url).toBe('/api/currentUser');
    // The backend's session cookie goes with every request.
    expect(sent[0].withCredentials).toBe(true);
  });

  it('resolves with the response body, not the whole response, as Umi did', async () => {
    const body = { success: true, data: { name: 'Serati Ma' } };
    const { adapter } = fakeNetwork(body);

    await expect(request('/api/currentUser', { adapter })).resolves.toEqual(
      body,
    );
  });

  it('treats a "success: false" body as an error, and shows its message', async () => {
    const { adapter } = fakeNetwork({
      success: false,
      errorMessage: 'This is an error',
      showType: 2,
    });

    await expect(request('/api/rule', { adapter })).rejects.toMatchObject({
      name: 'BizError',
    });
    expect(message.error).toHaveBeenCalledWith('This is an error');
  });

  it('with skipErrorHandler, rejects without showing anything', async () => {
    const { adapter } = fakeNetwork({
      success: false,
      errorMessage: 'This is an error',
      showType: 2,
    });

    await expect(
      request('/api/currentUser', { adapter, skipErrorHandler: true }),
    ).rejects.toMatchObject({ name: 'BizError' });
    expect(message.error).not.toHaveBeenCalled();
  });
});

describe('apiUrlFrom', () => {
  it("defaults to the backend's own local address (Decision 22)", () => {
    expect(apiUrlFrom({})).toBe('http://localhost:8000');
  });

  it("uses API_URL when it's set, such as the backend's cloud address", () => {
    expect(apiUrlFrom({ API_URL: 'https://api.example.com' })).toBe(
      'https://api.example.com',
    );
  });
});
