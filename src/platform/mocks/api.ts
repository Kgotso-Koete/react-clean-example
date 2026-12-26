// Where the fake API answers (plan 2, Step 3; Decision 22): at the API's own
// address, the same API_URL setting our `request` sends to, never at the
// page's address. A page opened at http://127.0.0.1:5173 calls
// http://localhost:8000 (the default), which a browser counts as another
// address, so a handler written as a bare '/api/...', which only matches the
// page's own address, would miss it.
//
// `api.get('/api/currentUser', ...)` is MSW's `http.get` with the API's
// address in front of the path, and likewise for `post` and `all`.
// https://mswjs.io/docs/api/http
import { http } from 'msw';
import { apiUrlFrom } from '../request';

const apiUrl = apiUrlFrom({ API_URL: process.env.API_URL });

// The full address of one of the API's paths, such as
// http://localhost:8000/api/currentUser.
const at = (path: string) => `${apiUrl}${path}`;

export const api = {
  get: ((path: string, ...rest: [any, any?]) =>
    http.get(at(path), ...rest)) as typeof http.get,
  post: ((path: string, ...rest: [any, any?]) =>
    http.post(at(path), ...rest)) as typeof http.post,
  all: ((path: string, ...rest: [any, any?]) =>
    http.all(at(path), ...rest)) as typeof http.all,
};
