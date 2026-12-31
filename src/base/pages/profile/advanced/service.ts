import { request } from '@shared/request';

export async function queryAdvancedProfile() {
  return request('/api/profile/advanced');
}
