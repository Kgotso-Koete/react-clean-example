// The fake API's lists of projects (plan 2, Step 2), rewritten with the same
// answers from upstream's mock/fakeList.ts (the search lists),
// src/pages/list/basic-list/_mock.ts and src/pages/list/card-list/_mock.ts.
import { api } from '@shared/mocks/api';
import { fakeList } from '@shared/mocks/data';
import { HttpResponse } from 'msw';

// How many items the page asked for (`?count=`), or `fallback`.
const countFrom = (request: Request, fallback: number) =>
  Number(new URL(request.url).searchParams.get('count')) * 1 || fallback;

const listAnswer = (list: ReturnType<typeof fakeList>) =>
  HttpResponse.json({ data: { list } });

// The basic list's items, so adding, changing and deleting one answers with
// the list as it now is. As upstream, it starts again whenever the list is
// fetched, so it isn't kept in localStorage.
let sourceData: ReturnType<typeof fakeList> = [];

type BasicListBody = { method?: 'delete' | 'update' | 'post'; id?: string };

export const listsHandlers = [
  // The search lists: articles, projects and applications.
  api.get('/api/fake_list', ({ request }) =>
    listAnswer(fakeList(countFrom(request, 20))),
  ),

  api.get('/api/card_fake_list', ({ request }) =>
    listAnswer(fakeList(countFrom(request, 20))),
  ),

  api.get('/api/get_list', ({ request }) => {
    sourceData = fakeList(countFrom(request, 20));
    return listAnswer(sourceData);
  }),

  api.post('/api/post_fake_list', async ({ request }) => {
    const body = (await request.json()) as BasicListBody;
    const { method, id } = body;
    let result = sourceData || [];

    switch (method) {
      case 'delete':
        result = result.filter((item) => item.id !== id);
        break;
      case 'update':
        result.forEach((item, i) => {
          if (item.id === id) {
            result[i] = { ...item, ...body };
          }
        });
        break;
      case 'post':
        result.unshift({
          ...(body as ReturnType<typeof fakeList>[number]),
          id: `fake-list-${result.length}`,
          createdAt: Date.now(),
        });
        break;
      default:
        break;
    }

    return listAnswer(result);
  }),
];
