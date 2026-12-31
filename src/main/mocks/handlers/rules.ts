// The fake API's rules table, behind the table list page (plan 2, Step 2),
// rewritten from upstream's mock/listTableList.ts with the same answers.
//
// One change on purpose (Decision 21): the table, with any rule added, changed
// or deleted, is remembered in this browser's localStorage, so it keeps its
// changes across page loads as Umi's fake API kept them in its server.
import { api } from '@shared/mocks/api';
import { recall, remember } from '@shared/mocks/memory';
import dayjs from 'dayjs';
import { HttpResponse } from 'msw';

const AVATARS = [
  'https://gw.alipayobjects.com/zos/rmsportal/eeHMaZBwmTvLdIwMfBpg.png',
  'https://gw.alipayobjects.com/zos/rmsportal/udxAbMEhpwthVVcjLXik.png',
];

// `pageSize` fake rules, newest first.
const genList = (current: number, pageSize: number) => {
  const tableListDataSource: API.RuleListItem[] = [];

  for (let i = 0; i < pageSize; i += 1) {
    const index = (current - 1) * 10 + i;
    tableListDataSource.push({
      key: index,
      disabled: i % 6 === 0,
      href: 'https://ant.design',
      avatar: AVATARS[i % 2],
      name: `TradeCode ${index}`,
      owner: '曲丽丽',
      desc: '这是一段描述',
      callNo: Math.floor(Math.random() * 1000),
      status: Math.floor(Math.random() * 10) % 4,
      updatedAt: dayjs().format('YYYY-MM-DD'),
      createdAt: dayjs().format('YYYY-MM-DD'),
      progress: Math.ceil(Math.random() * 100),
    });
  }
  tableListDataSource.reverse();
  return tableListDataSource;
};

// The table: 100 rules the first time this browser asks, then whatever it
// has become.
const getRules = () => recall('rules', () => genList(1, 100));
const setRules = (rules: API.RuleListItem[]) => remember('rules', rules);

type RuleBody = {
  method?: 'delete' | 'post' | 'update';
  name?: string;
  desc?: string;
  key?: number | number[];
};

export const rulesHandlers = [
  // One page of the table, optionally sorted, filtered and searched by name.
  api.get('/api/rule', ({ request }) => {
    const query = new URL(request.url).searchParams;
    // As upstream: query values are strings, multiplied as numbers below.
    const current = query.get('current') ?? 1;
    const pageSize = query.get('pageSize') ?? 10;
    const sorter = query.get('sorter');
    const filter = query.get('filter');
    const name = query.get('name');
    const tableListDataSource = getRules();

    let dataSource = [...tableListDataSource].slice(
      (Number(current) - 1) * Number(pageSize),
      Number(current) * Number(pageSize),
    );
    if (sorter) {
      const sorterByKey = JSON.parse(sorter);
      dataSource = dataSource.sort((prev, next) => {
        let sortNumber = 0;
        (Object.keys(sorterByKey) as Array<keyof API.RuleListItem>).forEach(
          (key) => {
            const nextSort = next?.[key] as number;
            const preSort = prev?.[key] as number;
            if (sorterByKey[key] === 'descend') {
              if (preSort - nextSort > 0) {
                sortNumber += -1;
              } else {
                sortNumber += 1;
              }
              return;
            }
            if (preSort - nextSort > 0) {
              sortNumber += 1;
            } else {
              sortNumber += -1;
            }
          },
        );
        return sortNumber;
      });
    }
    if (filter) {
      const filterByKey = JSON.parse(filter) as { [key: string]: string[] };
      if (Object.keys(filterByKey).length > 0) {
        dataSource = dataSource.filter((item) =>
          (Object.keys(filterByKey) as Array<keyof API.RuleListItem>).some(
            (key) => {
              if (!filterByKey[key]) {
                return true;
              }
              return filterByKey[key].includes(`${item[key]}`);
            },
          ),
        );
      }
    }
    if (name) {
      dataSource = dataSource.filter((data) => data?.name?.includes(name));
    }

    return HttpResponse.json({
      data: dataSource,
      total: tableListDataSource.length,
      success: true,
      pageSize,
      current: Number.parseInt(`${query.get('current')}`, 10) || 1,
    });
  }),

  // Adds, changes or deletes rules, by the body's `method`.
  api.post('/api/rule', async ({ request }) => {
    const { method, name, desc, key } = (await request.json()) as RuleBody;
    let tableListDataSource = getRules();

    switch (method) {
      case 'delete': {
        const keys = ([] as number[]).concat(key ?? []);
        tableListDataSource = tableListDataSource.filter(
          (item) => keys.indexOf(item.key as number) === -1,
        );
        setRules(tableListDataSource);
        break;
      }
      case 'post': {
        const i = Math.ceil(Math.random() * 10000);
        const newRule: API.RuleListItem = {
          key: tableListDataSource.length,
          href: 'https://ant.design',
          avatar: AVATARS[i % 2],
          name,
          owner: '曲丽丽',
          desc,
          callNo: Math.floor(Math.random() * 1000),
          status: Math.floor(Math.random() * 10) % 2,
          updatedAt: dayjs().format('YYYY-MM-DD'),
          createdAt: dayjs().format('YYYY-MM-DD'),
          progress: Math.ceil(Math.random() * 100),
        };
        tableListDataSource.unshift(newRule);
        setRules(tableListDataSource);
        return HttpResponse.json(newRule);
      }
      case 'update': {
        let newRule = {};
        tableListDataSource = tableListDataSource.map((item) => {
          if (item.key === key) {
            newRule = { ...item, desc, name };
            return { ...item, desc, name };
          }
          return item;
        });
        setRules(tableListDataSource);
        return HttpResponse.json(newRule);
      }
      default:
        break;
    }

    return HttpResponse.json({
      list: tableListDataSource,
      pagination: { total: tableListDataSource.length },
    });
  }),
];
