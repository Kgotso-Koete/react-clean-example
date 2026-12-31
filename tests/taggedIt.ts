// Vitest's `it`, with every test it makes tagged with the stories it proves
// (plan 3, Step 4; Decision 7), so the story counts can be printed
// (tests/reporters/story-counts.ts). A test file makes its own:
//
//   const it = taggedIt('WFND.D4.DV.J4.A2');
//   it('sends a logged-out visit to the login page', () => { ... });
//
// Why not Vitest's own forms: tags on a describe block are refused by Biome's
// usePlaywrightValidDescribeCallback (meant for Playwright, it wants a
// describe's second argument to be its function), and tags as each test's
// second argument make Biome split and re-indent every test whose title is
// long. Named `it`, the tests keep their usual one-line form.
//
// Test support (AGENTS.md Clause 8.4): small enough to trust, with no test of
// its own.
import { type TestFunction, it as vitestIt } from 'vitest';

export function taggedIt(...stories: string[]) {
  return (name: string, fn: TestFunction) =>
    vitestIt(name, { tags: stories }, fn);
}
