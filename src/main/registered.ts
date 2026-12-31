// What the listed modules give the app (src/main/modules.ts), checked and
// gathered once, when the app starts (plan 3, Step 5). The start-up file
// (src/main/index.tsx) reads the routes and translations, and the fake API
// (src/main/mocks/handlers.ts) the answers. A wrong list stops the app here,
// with a message naming what's wrong (WMOD.D1.DV.J1.A3).
//
// DISPLAY_DEMO_PAGES=false leaves upstream's demo pages out (Step 6,
// WMOD.D2.DV.J2.A1); its value is written into the app when it's built
// (config/settings.ts).
import { demoPagesShown, listed } from './demoPages';
import { modules } from './modules';
import { register } from './registry';

export const registered = register(
  listed(modules, demoPagesShown(process.env.DISPLAY_DEMO_PAGES)),
);
