// Picks up expect.element / locator type augmentations for TypeScript
import 'vitest-browser-react';
import { localeInfo } from '@main/i18n/messages';
import { beforeEach } from 'vitest';

// The app's languages, with every listed module's texts added, handed to the
// language engine as src/main/index.tsx hands them in at start-up (plan 3,
// Steps 2 and 5), so every test sees the messages the app shows, a module's
// own included. A test that needs other languages hands in its own and puts
// these back.
//
// Imported inside the hook, not at the top: a test file that mocks the engine
// (vi.mock('./locale'), as SelectLang.test.tsx does) registers its mock when
// the file loads, after this setup file's top-level imports have run; an
// engine already loaded here (directly, or through the modules' fake API,
// which uses our request, which uses the engine) would be the real one, and
// the mock would never apply. By the time the hook runs, the mock is in
// place. A test that replaces the whole engine with a mock of its own
// (request.test.ts) has no setLanguages, and needs none: `?.` skips it.
//
// A test that replaces part of the app's plumbing with a mock of its own
// (upstream's account-settings tests mock @shared/request with only
// `request`) can make the modules fail to load: their fake API reaches the
// request module for the API's address. Such a test doesn't show a module's
// texts, so it gets upstream's languages alone.
beforeEach(async () => {
  const engine = await import('@shared/i18n/locale');
  engine.setLanguages?.(await appLanguages());
});

async function appLanguages() {
  try {
    const { registered } = await import('@main/registered');
    const { mergeMessages } = await import('@main/registry');
    return mergeMessages(localeInfo, registered.messages);
  } catch {
    return localeInfo;
  }
}
