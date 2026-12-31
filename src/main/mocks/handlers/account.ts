// The fake API behind the account centre and account settings pages (plan 2,
// Step 2), rewritten with the same answers from upstream's
// src/pages/account/center/_mock.ts and src/pages/account/settings/_mock.ts.
import { api } from '@shared/mocks/api';
import {
  avatars,
  defaultUser,
  desc,
  fakeList,
  titles,
} from '@shared/mocks/data';
import { HttpResponse } from 'msw';
import { getCityOptions, provinceOptions } from '@/utils/chinaDivision';

// The six team projects on the account centre page.
function getProjectNotice() {
  return titles.slice(0, 6).map((title, i) => ({
    id: `xxx${i + 1}`,
    title,
    logo: avatars[i],
    description: desc[i % desc.length],
    updatedAt: i % 2 === 0 ? new Date() : new Date('2017-07-24'),
    member: [
      '科学搬砖组',
      '全组都是吴彦祖',
      '中二少女团',
      '程序员日常',
      '高逼格设计天团',
      '骗你来学计算机',
    ][i],
    href: '',
    memberLink: '',
  }));
}

export const accountHandlers = [
  // The account centre.
  api.get('/api/fake_list_Detail', ({ request }) => {
    const count =
      Number(new URL(request.url).searchParams.get('count')) * 1 || 5;
    return HttpResponse.json({ data: { list: fakeList(count) } });
  }),
  api.get('/api/currentUserDetail', () =>
    HttpResponse.json({
      data: { ...defaultUser, notice: getProjectNotice() },
    }),
  ),

  // The account settings.
  api.get('/api/accountSettingCurrentUser', () =>
    HttpResponse.json({ data: defaultUser }),
  ),
  api.get('/api/geographic/province', () =>
    HttpResponse.json({ data: provinceOptions }),
  ),
  api.get<{ province: string }>(
    '/api/geographic/city/:province',
    ({ params }) =>
      HttpResponse.json({ data: getCityOptions(params.province) }),
  ),
];
