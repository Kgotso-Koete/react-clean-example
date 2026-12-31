// Every handler of the fake API (plan 2, Step 2; Decision 8), one list per
// area of upstream's pages, then the answers of every module listed in
// src/main/modules.ts (plan 3, Step 5), which a module declares itself: a
// new module's answers are never added here.
import { csrfFakeApi } from '@shared/mocks/csrf';
import { registered } from '../registered';
import { accountHandlers } from './handlers/account';
import { dashboardHandlers } from './handlers/dashboard';
import { formsHandlers } from './handlers/forms';
import { listsHandlers } from './handlers/lists';
import { noticesHandlers } from './handlers/notices';
import { profileHandlers } from './handlers/profile';
import { rulesHandlers } from './handlers/rules';
import { userHandlers } from './handlers/user';

export const handlers = [
  // The CSRF token every write fetches first (plan 4, Step 2).
  ...csrfFakeApi,
  ...userHandlers,
  ...noticesHandlers,
  ...rulesHandlers,
  ...listsHandlers,
  ...accountHandlers,
  ...formsHandlers,
  ...profileHandlers,
  ...dashboardHandlers,
  ...registered.fakeApi,
];
