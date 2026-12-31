// The registry (plan 3, Step 5; Decision 10): checks the list of modules in
// src/main/modules.ts and gathers what they give the app, so one entry in
// that list wires a module in, and removing the entry takes it out
// (WMOD.D1.DV.J1.A2, A3). The backend's model is its registry, which refuses
// to start with a missing module, naming it (its plan 16, Decisions 2 and 13).
import type { LocaleInfo } from '@shared/i18n/locale';
import type {
  Messages,
  ModuleDeclaration,
  ModuleRoute,
  SessionPort,
} from '@shared/module';
import type { HttpHandler } from 'msw';

// What the listed modules give the app, gathered in the list's order.
export type Registered = {
  routes: ModuleRoute[];
  messages: Record<string, Messages>;
  fakeApi: HttpHandler[];
  // The first listed module's session, if any provides one (plan 4, Step 5).
  session?: SessionPort;
};

// Checks the list and gathers it. Stops the start-up, with a message naming
// what's wrong, when two modules share a name or a module needs one that
// isn't listed: a half-wired app is worse than one that doesn't start.
export function register(modules: ModuleDeclaration[]): Registered {
  const names = new Set<string>();
  for (const module of modules) {
    if (names.has(module.name)) {
      throw new Error(
        `src/main/modules.ts: two modules are named '${module.name}'`,
      );
    }
    names.add(module.name);
  }
  for (const module of modules) {
    for (const need of module.needs) {
      if (!names.has(need)) {
        throw new Error(
          `src/main/modules.ts: the module '${module.name}' needs '${need}', which isn't listed`,
        );
      }
    }
  }

  const messages: Record<string, Messages> = {};
  for (const module of modules) {
    for (const [language, texts] of Object.entries(module.messages)) {
      messages[language] = { ...messages[language], ...texts };
    }
  }

  return {
    routes: modules.flatMap((module) => module.routes),
    messages,
    fakeApi: modules.flatMap((module) => module.fakeApi),
    session: modules.find((module) => module.session)?.session,
  };
}

// The app's languages with the modules' translations added. A language the
// modules have no translation in gets their English, so no text ever shows
// as its id. Returns a new list; the one it's given is left as it was.
export function mergeMessages(
  languages: Record<string, LocaleInfo>,
  moduleMessages: Record<string, Messages>,
): Record<string, LocaleInfo> {
  const english = moduleMessages['en-US'] ?? {};
  return Object.fromEntries(
    Object.entries(languages).map(([language, info]) => [
      language,
      {
        ...info,
        messages: {
          ...info.messages,
          ...english,
          ...moduleMessages[language],
        },
      },
    ]),
  );
}
