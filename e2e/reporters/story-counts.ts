// Prints, at the end of every Playwright run, how many end-to-end tests (FE)
// each user story has, and how many of them passed (WFND.D2.DV.J2.A4), so a
// stories file's "Tests passing" column is copied from a run, never typed
// (AGENTS.md 6.1). It is the frontend's counterpart of the backend's
// conftest.py counts, and like them it is test-support code, not application
// code: written directly, with no test of its own (AGENTS.md 2.1).
//
// A test names its stories with Playwright's tag option, one tag per story,
// each starting with @ as Playwright requires:
//
//   test('shows the analysis dashboard', { tag: '@WFND.D4.DV.J4.A1' }, ...)
//
// The output looks like this:
//
//   Story counts, end-to-end tests (FE):
//     WFND.D4.DV.J4.A1: 29/29 (FE)
//   Untagged end-to-end tests (FE): 1
//     login.spec.ts › Login Page › should show login form
//
// Unit (FU) and integration (FI) tests are Vitest's, and get their own counts
// once plan 3 tags them; this reporter only ever sees end-to-end tests.
//
// Reporter API: https://playwright.dev/docs/api/class-reporter
import type {
  FullConfig,
  Reporter,
  Suite,
  TestCase,
} from '@playwright/test/reporter';

// A story ID such as WFND.D4.DV.J4.A1: feature code, domain, actor, journey,
// action (AGENTS.md 6.1). Tags that aren't story IDs (a future @slow, say)
// are ignored, so they never show up as a story.
const STORY_TAG = /^@([A-Z]+\.D\d+\.[A-Z]+\.J\d+\.A\d+)$/;

class StoryCountsReporter implements Reporter {
  // The root of every test in the run, kept from onBegin for onEnd.
  private rootSuite: Suite | undefined;

  onBegin(_config: FullConfig, suite: Suite) {
    this.rootSuite = suite;
  }

  // Playwright keeps its own progress and summary output (dots, then
  // "2 passed") only when no reporter claims the terminal, and a reporter that
  // doesn't answer counts as claiming it. This one only adds a few lines at
  // the end, so it says no, and Playwright's own output stays.
  printsToStdio() {
    return false;
  }

  onEnd() {
    if (!this.rootSuite) return;

    // passed and run per story ID; a test tagged with two stories counts
    // for both (AGENTS.md 6.1).
    const counts = new Map<string, { passed: number; run: number }>();
    const untagged: string[] = [];

    for (const test of this.rootSuite.allTests()) {
      // outcome() is the test's final result across its retries: a test that
      // failed and then passed on a retry is "flaky", and counts as passed,
      // as Playwright's own summary does. A skipped test, or one that never
      // ran, counts as run but not passed, so a gap can't hide.
      const outcome = test.outcome();
      const passed = outcome === 'expected' || outcome === 'flaky';

      const stories = storiesOf(test);
      if (stories.length === 0) {
        untagged.push(nameOf(test));
        continue;
      }
      for (const story of stories) {
        const count = counts.get(story) ?? { passed: 0, run: 0 };
        count.run += 1;
        if (passed) count.passed += 1;
        counts.set(story, count);
      }
    }

    // Story IDs in their natural order: A2 before A10.
    const stories = [...counts.keys()].sort((a, b) =>
      a.localeCompare(b, 'en', { numeric: true }),
    );

    const lines = ['', 'Story counts, end-to-end tests (FE):'];
    if (stories.length === 0) lines.push('  (no test is tagged with a story)');
    for (const story of stories) {
      const { passed, run } = counts.get(story) ?? { passed: 0, run: 0 };
      lines.push(`  ${story}: ${passed}/${run} (FE)`);
    }
    lines.push(`Untagged end-to-end tests (FE): ${untagged.length}`);
    for (const name of untagged) lines.push(`  ${name}`);

    console.log(lines.join('\n'));
  }
}

// The story IDs a test is tagged with, without their @, once each. test.tags
// includes the tags of the describe blocks around it.
function storiesOf(test: TestCase): string[] {
  const stories = new Set<string>();
  for (const tag of test.tags) {
    const match = STORY_TAG.exec(tag);
    if (match) stories.add(match[1]);
  }
  return [...stories];
}

// A test's file and titles, such as
// "login.spec.ts › Login Page › should show login form". titlePath() starts
// with the root suite's empty title and the project's name ("chromium"),
// which are dropped.
function nameOf(test: TestCase): string {
  return test.titlePath().slice(2).join(' › ');
}

export default StoryCountsReporter;
