// The fake API behind the three dashboards (plan 2, Step 2), rewritten with
// the same answers from upstream's _mock.ts files in
// src/pages/dashboard/analysis/, monitor/ and workplace/.
//
// The analysis and workplace dashboards' chart data was built by the same
// code in both files; it's written once here, in chartData(), and built
// separately for each, so each still gets its own random numbers, built once
// when the fake API starts, as before. Only the offline chart differs.
import { api } from '@shared/mocks/api';
import { avatars, titles } from '@shared/mocks/data';
import dayjs from 'dayjs';
import mockjs from 'mockjs';
import { HttpResponse } from 'msw';
// The monitor dashboard's map data, kept beside its page.
import mapGeoData from '@/pages/dashboard/monitor/mock/map-geo';
import mapGridData from '@/pages/dashboard/monitor/mock/map-grid';

const DAY = 1000 * 60 * 60 * 24;
const HALF_HOUR = 1000 * 60 * 30;

const salesTypeData = [
  { x: '家用电器', y: 4544 },
  { x: '食用酒水', y: 3321 },
  { x: '个护健康', y: 3113 },
  { x: '服饰箱包', y: 2341 },
  { x: '母婴产品', y: 1231 },
  { x: '其他', y: 1231 },
];

const salesTypeDataOnline = [
  { x: '家用电器', y: 244 },
  { x: '食用酒水', y: 321 },
  { x: '个护健康', y: 311 },
  { x: '服饰箱包', y: 41 },
  { x: '母婴产品', y: 121 },
  { x: '其他', y: 111 },
];

const salesTypeDataOffline = [
  { x: '家用电器', y: 99 },
  { x: '食用酒水', y: 188 },
  { x: '个护健康', y: 344 },
  { x: '服饰箱包', y: 255 },
  { x: '其他', y: 65 },
];

const radarOriginData = [
  { name: '个人', ref: 10, koubei: 8, output: 4, contribute: 5, hot: 7 },
  { name: '团队', ref: 3, koubei: 9, output: 6, contribute: 3, hot: 1 },
  { name: '部门', ref: 4, koubei: 1, output: 6, contribute: 5, hot: 7 },
];

const radarTitleMap = {
  ref: '引用',
  koubei: '口碑',
  output: '产量',
  contribute: '贡献',
  hot: '热度',
};

// The radar chart's points: one per person and measure.
const radarData: { name: string; label: string; value: number }[] = [];
radarOriginData.forEach((item) => {
  Object.keys(item).forEach((key) => {
    if (key !== 'name') {
      radarData.push({
        name: item.name,
        label: radarTitleMap[key as 'ref'],
        value: item[key as 'ref'],
      });
    }
  });
});

// One day per value, from today.
function daily(values: number[]) {
  const beginDay = Date.now();
  return values.map((y, i) => ({
    x: dayjs(new Date(beginDay + DAY * i)).format('YYYY-MM-DD'),
    y,
  }));
}

// The charts the analysis and workplace dashboards share; `offlineChartData`
// is each one's own.
function chartData(offlineChartData: unknown[]) {
  const salesData = [];
  for (let i = 0; i < 12; i += 1) {
    salesData.push({
      x: `${i + 1}月`,
      y: Math.floor(Math.random() * 1000) + 200,
    });
  }
  const searchData = [];
  for (let i = 0; i < 50; i += 1) {
    searchData.push({
      index: i + 1,
      keyword: `搜索关键词-${i}`,
      count: Math.floor(Math.random() * 1000),
      range: Math.floor(Math.random() * 100),
      status: Math.floor((Math.random() * 10) % 2),
    });
  }
  const offlineData = [];
  for (let i = 0; i < 10; i += 1) {
    offlineData.push({
      name: `Stores ${i}`,
      cvr: Math.ceil(Math.random() * 9) / 10,
    });
  }
  return {
    visitData: daily([7, 5, 4, 2, 4, 7, 5, 6, 5, 9, 6, 3, 1, 5, 3, 6, 5]),
    visitData2: daily([1, 6, 4, 8, 3, 7, 2]),
    salesData,
    searchData,
    offlineData,
    offlineChartData,
    salesTypeData,
    salesTypeDataOnline,
    salesTypeDataOffline,
    radarData,
  };
}

// The analysis dashboard's offline chart: two series per half hour.
const analysisOfflineChart = [];
for (let i = 0; i < 20; i += 1) {
  const date = dayjs(Date.now() + HALF_HOUR * i).format('HH:mm');
  analysisOfflineChart.push({
    date,
    type: '客流量',
    value: Math.floor(Math.random() * 100) + 10,
  });
  analysisOfflineChart.push({
    date,
    type: '支付笔数',
    value: Math.floor(Math.random() * 100) + 10,
  });
}

// The workplace dashboard's offline chart: both series in one point.
const workplaceOfflineChart = [];
for (let i = 0; i < 20; i += 1) {
  workplaceOfflineChart.push({
    x: Date.now() + HALF_HOUR * i,
    y1: Math.floor(Math.random() * 100) + 10,
    y2: Math.floor(Math.random() * 100) + 10,
  });
}

const analysisChartData = chartData(analysisOfflineChart);
const workplaceChartData = chartData(workplaceOfflineChart);

// The people in the workplace dashboard's activity feed.
const avatars2 = [
  'https://gw.alipayobjects.com/zos/rmsportal/BiazfanxmamNRoxxVxka.png',
  'https://gw.alipayobjects.com/zos/rmsportal/cnrhVkzwxjPwAaCfPbdc.png',
  'https://gw.alipayobjects.com/zos/rmsportal/gaOngJwsRYRaVAuXXcmB.png',
  'https://gw.alipayobjects.com/zos/rmsportal/ubnKSIfAJTxIgXOKlciN.png',
  'https://gw.alipayobjects.com/zos/rmsportal/WhxKECPNujWoWEFNdnJE.png',
  'https://gw.alipayobjects.com/zos/rmsportal/jZUIxmJycoymBprLOUbT.png',
  'https://gw.alipayobjects.com/zos/rmsportal/psOgztMplJMGpVEqfcgF.png',
  'https://gw.alipayobjects.com/zos/rmsportal/ZpBqSxLxVEXfcUNoPKrz.png',
  'https://gw.alipayobjects.com/zos/rmsportal/laiEnJdGHVOhJrUShBaJ.png',
  'https://gw.alipayobjects.com/zos/rmsportal/UrQsqscbKEpNuJcvBZBu.png',
];

// The workplace dashboard's six projects. Each answer is built when asked,
// so "today" stays today.
const projectNotice = () => [
  {
    id: 'xxx1',
    title: titles[0],
    logo: avatars[0],
    description: '那是一种内在的东西，他们到达不了，也无法触及的',
    updatedAt: new Date(),
    member: '科学搬砖组',
    href: '',
    memberLink: '',
  },
  {
    id: 'xxx2',
    title: titles[1],
    logo: avatars[1],
    description: '希望是一个好东西，也许是最好的，好东西是不会消亡的',
    updatedAt: new Date('2017-07-24'),
    member: '全组都是吴彦祖',
    href: '',
    memberLink: '',
  },
  {
    id: 'xxx3',
    title: titles[2],
    logo: avatars[2],
    description: '城镇中有那么多的酒馆，她却偏偏走进了我的酒馆',
    updatedAt: new Date(),
    member: '中二少女团',
    href: '',
    memberLink: '',
  },
  {
    id: 'xxx4',
    title: titles[3],
    logo: avatars[3],
    description: '那时候我只会想自己想要什么，从不想自己拥有什么',
    updatedAt: new Date('2017-07-23'),
    member: '程序员日常',
    href: '',
    memberLink: '',
  },
  {
    id: 'xxx5',
    title: titles[4],
    logo: avatars[4],
    description: '凛冬将至',
    updatedAt: new Date('2017-07-23'),
    member: '高逼格设计天团',
    href: '',
    memberLink: '',
  },
  {
    id: 'xxx6',
    title: titles[5],
    logo: avatars[5],
    description: '生命就像一盒巧克力，结果往往出人意料',
    updatedAt: new Date('2017-07-23'),
    member: '骗你来学计算机',
    href: '',
    memberLink: '',
  },
];

const GITHUB = 'https://github.com/';

// The workplace dashboard's activity feed.
const activities = () => [
  {
    id: 'trend-1',
    updatedAt: new Date(),
    user: { name: '曲丽丽', avatar: avatars2[0] },
    group: { name: '高逼格设计天团', link: GITHUB },
    project: { name: '六月迭代', link: GITHUB },
    template: '在 @{group} 新建项目 @{project}',
  },
  {
    id: 'trend-2',
    updatedAt: new Date(),
    user: { name: '付小小', avatar: avatars2[1] },
    group: { name: '高逼格设计天团', link: GITHUB },
    project: { name: '六月迭代', link: GITHUB },
    template: '在 @{group} 新建项目 @{project}',
  },
  {
    id: 'trend-3',
    updatedAt: new Date(),
    user: { name: '林东东', avatar: avatars2[2] },
    group: { name: '中二少女团', link: GITHUB },
    project: { name: '六月迭代', link: GITHUB },
    template: '在 @{group} 新建项目 @{project}',
  },
  {
    id: 'trend-4',
    updatedAt: new Date(),
    user: { name: '周星星', avatar: avatars2[4] },
    project: { name: '5 月日常迭代', link: GITHUB },
    template: '将 @{project} 更新至已发布状态',
  },
  {
    id: 'trend-5',
    updatedAt: new Date(),
    user: { name: '朱偏右', avatar: avatars2[3] },
    project: { name: '工程效能', link: GITHUB },
    comment: { name: '留言', link: GITHUB },
    template: '在 @{project} 发布了 @{comment}',
  },
  {
    id: 'trend-6',
    updatedAt: new Date(),
    user: { name: '乐哥', avatar: avatars2[5] },
    group: { name: '程序员日常', link: GITHUB },
    project: { name: '品牌迭代', link: GITHUB },
    template: '在 @{group} 新建项目 @{project}',
  },
];

export const dashboardHandlers = [
  // The analysis dashboard.
  api.get('/api/fake_analysis_chart_data', () =>
    HttpResponse.json({ data: analysisChartData }),
  ),

  // The monitor dashboard: 100 random cities, and its two maps.
  api.get('/api/tags', () =>
    HttpResponse.json({
      data: mockjs.mock({
        'list|100': [{ name: '@city', 'value|1-100': 150, 'type|0-2': 1 }],
      }),
    }),
  ),
  api.get('/api/monitor/map-geo', () => HttpResponse.json(mapGeoData)),
  api.get('/api/monitor/map-grid', () => HttpResponse.json(mapGridData)),

  // The workplace dashboard.
  api.get('/api/project/notice', () =>
    HttpResponse.json({ data: projectNotice() }),
  ),
  api.get('/api/activities', () => HttpResponse.json({ data: activities() })),
  api.get('/api/fake_workplace_chart_data', () =>
    HttpResponse.json({ data: workplaceChartData }),
  ),
];
