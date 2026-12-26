// Written by upstream's generator until plan 2's Step 3; since then ordinary
// application code over our own `request` (see api.ts, Decision 7).
import { request } from '@/platform/request';

/** 发送验证码 POST /api/login/captcha */
export async function getFakeCaptcha(
  params: {
    // query
    /** 手机号 */
    phone?: string;
  },
  options?: { [key: string]: any },
) {
  return request<API.FakeCaptcha>('/api/login/captcha', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  });
}
