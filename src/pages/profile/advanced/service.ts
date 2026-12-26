import { request } from '@/platform/request';

export async function queryAdvancedProfile() {
  return request('/api/profile/advanced');
}
