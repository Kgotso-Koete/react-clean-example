// Every story ID written in the stories files (plan 3, Step 4; Decision 7),
// so vitest.config.ts can declare each one as a test tag. With Vitest's
// strictTags (on by default), a test tagged with an ID no stories file holds,
// a mistyped WMOD.D1.DV.J1.A4 for A3 say, fails its whole file before any
// test runs, naming the tag (https://vitest.dev/guide/test-tags). The
// stories files stay the one source of truth: a story written there can be
// tagged at once.
//
// Test support (AGENTS.md Clause 8.4): written directly and kept simple, with
// no test of its own; a mistake here shows as every tagged file failing.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const STORIES_DIR = join(__dirname, '..', 'docs', 'plans', 'user-stories');

// A story's own row starts with its ID in the first cell, as
// `<tr><td>WMOD.D1.DV.J1.A2</td>` (greyed-out rows carry a style:
// `<tr style="…"><td>…`). The ID's shape is the end-to-end reporter's
// (e2e/reporters/story-counts.ts): feature code, domain, actor, journey,
// action. Matching only a row's first cell leaves out IDs a story merely
// cites, such as the backend's.
const STORY_ROW = /<tr[^>]*>\s*<td>([A-Z]+\.D\d+\.[A-Z]+\.J\d+\.A\d+)<\/td>/g;

export function storyIds(dir: string = STORIES_DIR): string[] {
  const ids = new Set<string>();
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.md')) continue;
    const text = readFileSync(join(dir, file), 'utf-8');
    for (const match of text.matchAll(STORY_ROW)) ids.add(match[1]);
  }
  return [...ids].sort();
}
