// Prints, at the end of every Vitest run, how many unit (FU) and integration
// (FI) tests each user story has, and how many of them passed
// (WFND.D2.DV.J2.A4), so a stories file's "Tests passing" column is copied
// from a run, never typed (AGENTS.md Clause 6.3). The twin of the end-to-end
// reporter, e2e/reporters/story-counts.ts, which counts the end-to-end tests
// (FE); like it, test support: written directly, with no test of its own
// (AGENTS.md Clause 8.4).
//
// A test names its stories with Vitest's tags (plan 3, Decision 7), through
// an `it` that tags every test it makes (tests/taggedIt.ts):
//
//   const it = taggedIt('WACC.D2.US.J2.A2');
//   it('refuses a username of 4 characters', () => { ... });
//
// The kind comes from the test's group (plan 3, Step 4): `integration` is FI;
// `unit` and `architecture` are FU. The output looks like this:
//
//   Story counts, unit (FU) and integration (FI) tests:
//     WACC.D2.US.J2.A2: 12/12 (FU), 3/3 (FI)
//   Untagged unit and integration tests: 2
//     (FU) src/shared/request.test.ts › request › resolves with the body
//
// Reporter API: https://vitest.dev/advanced/api/reporters
import type { Reporter, TestCase, TestModule } from 'vitest/node';

// A story ID, as the end-to-end reporter matches it. Tags that aren't story
// IDs are ignored, so they never show up as a story.
const STORY_ID = /^[A-Z]+\.D\d+\.[A-Z]+\.J\d+\.A\d+$/;

type Kind = 'FU' | 'FI';
type Count = { passed: number; run: number };

// A group that runs in the browser is named with its browser, such as
// "integration (chromium)", so the name's start is what tells the kind.
function kindOf(test: TestCase): Kind {
  return test.project.name.startsWith('integration') ? 'FI' : 'FU';
}

export default class StoryCountsReporter implements Reporter {
  onTestRunEnd(testModules: ReadonlyArray<TestModule>) {
    // passed and run per story and kind; a test tagged with two stories
    // counts for both.
    const counts = new Map<string, Record<Kind, Count>>();
    const untagged: string[] = [];

    for (const testModule of testModules) {
      for (const test of testModule.children.allTests()) {
        // A skipped test counts as run but not passed, so a gap can't hide.
        const passed = test.result().state === 'passed';
        const kind = kindOf(test);
        const stories = [
          ...new Set(test.tags.filter((tag) => STORY_ID.test(tag))),
        ];
        if (stories.length === 0) {
          untagged.push(
            `(${kind}) ${testModule.moduleId.replace(/^.*?\/(src|tests)\//, '$1/')} › ${test.fullName}`,
          );
          continue;
        }
        for (const story of stories) {
          const byKind = counts.get(story) ?? {
            FU: { passed: 0, run: 0 },
            FI: { passed: 0, run: 0 },
          };
          byKind[kind].run += 1;
          if (passed) byKind[kind].passed += 1;
          counts.set(story, byKind);
        }
      }
    }

    // Story IDs in their natural order: A2 before A10.
    const stories = [...counts.keys()].sort((a, b) =>
      a.localeCompare(b, 'en', { numeric: true }),
    );

    const lines = ['', 'Story counts, unit (FU) and integration (FI) tests:'];
    if (stories.length === 0) lines.push('  (no test is tagged with a story)');
    for (const story of stories) {
      const byKind = counts.get(story);
      if (!byKind) continue;
      // Both kinds, even at 0/0, so a missing kind stands out.
      const parts = (['FU', 'FI'] as const).map(
        (kind) => `${byKind[kind].passed}/${byKind[kind].run} (${kind})`,
      );
      lines.push(`  ${story}: ${parts.join(', ')}`);
    }
    lines.push(`Untagged unit and integration tests: ${untagged.length}`);
    for (const name of untagged) lines.push(`  ${name}`);

    console.log(lines.join('\n'));
  }
}
