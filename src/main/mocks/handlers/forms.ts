// The fake API behind the three form pages and the sign-up page (plan 2,
// Step 2), rewritten with the same answers from upstream's _mock.ts files in
// src/pages/form/basic-form/, advanced-form/, step-form/ and
// src/pages/user/register/. Each accepts whatever is sent.
import { api } from '@shared/mocks/api';
import { HttpResponse } from 'msw';

const ok = () => HttpResponse.json({ data: { message: 'Ok' } });

export const formsHandlers = [
  api.post('/api/basicForm', ok),
  api.post('/api/advancedForm', ok),
  api.post('/api/stepForm', ok),
  api.post('/api/register', () =>
    HttpResponse.json({ data: { status: 'ok', currentAuthority: 'user' } }),
  ),
];
