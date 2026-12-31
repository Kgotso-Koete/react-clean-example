// The fake API's CSRF token (plan 4, Step 2): the backend's
// GET /api/v1/account/csrf-token/, answered in its shape, so every write our
// API client sends (each fetches a token first, src/shared/request.ts) works
// with no backend, upstream's demo pages' writes included. Test support
// (AGENTS.md Clause 8.4): no test of its own. Listed first in the app's fake
// API (src/main/mocks/handlers.ts); a module's integration tests start their
// fake API with it too.
//
// The backend's contract (fastapi-clean-example,
// src/app/base/inbound/http/csrf/protection.py): the token comes in the body,
// and in a cookie the client never reads; a write sends it back in
// X-CSRF-Token. The fake API doesn't refuse a write without it: the API
// client's own tests prove the token is sent (WSEC.D2.AT.J2.A1).
import { HttpResponse } from 'msw';
import { api } from './api';

export const csrfFakeApi = [
  api.get('/api/v1/account/csrf-token/', () =>
    HttpResponse.json({ csrf_token: 'fake-csrf-token' }),
  ),
];
