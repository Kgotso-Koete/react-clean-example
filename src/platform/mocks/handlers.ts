// Every handler of the fake API (plan 2, Step 2; Decision 8), one list per
// area. A new area's handlers are added here.
import { accountHandlers } from './handlers/account';
import { dashboardHandlers } from './handlers/dashboard';
import { formsHandlers } from './handlers/forms';
import { listsHandlers } from './handlers/lists';
import { noticesHandlers } from './handlers/notices';
import { profileHandlers } from './handlers/profile';
import { rulesHandlers } from './handlers/rules';
import { userHandlers } from './handlers/user';

export const handlers = [
  ...userHandlers,
  ...noticesHandlers,
  ...rulesHandlers,
  ...listsHandlers,
  ...accountHandlers,
  ...formsHandlers,
  ...profileHandlers,
  ...dashboardHandlers,
];
