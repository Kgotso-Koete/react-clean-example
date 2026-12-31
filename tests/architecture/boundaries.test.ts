// Architecture tests (FU) for the boundary rules (plan 3, Step 3; Decision 6),
// run in Node, not the browser: dependency-cruiser reads files from disk.
//
// Stories:
// - WMOD.D3.DV.J3.A2: every boundary rule is proved to catch a break. Each
//   rule in .dependency-cruiser.cjs is run against a small made-up set of
//   files in tests/architecture/fixtures/<case>/src/, holding exactly one
//   forbidden import, and must catch it, by name; no application code is
//   broken to prove it (AGENTS.md Clause 8.2). The module names in the
//   fixtures (notes, tasks) are made up, which shows a new module is checked
//   without editing the rules.
// - WMOD.D3.DV.J3.A1: the real src/ breaks none of the rules (make check also
//   runs them, naming the file, the imported file and the rule).
//
// dependency-cruiser's API: https://github.com/sverweij/dependency-cruiser/blob/main/doc/api.md
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type {
  ICruiseResult,
  IFlattenedRuleSet,
  IForbiddenRuleType,
} from 'dependency-cruiser';
import { cruise } from 'dependency-cruiser';
import extractTSConfig from 'dependency-cruiser/config-utl/extract-ts-config';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..', '..');
const FIXTURES = join(__dirname, 'fixtures');

// The rules themselves, the file make check runs. A CommonJS file (the form
// dependency-cruiser's command reads), so it's loaded with require.
const config = createRequire(import.meta.url)(
  join(ROOT, '.dependency-cruiser.cjs'),
) as { forbidden: IForbiddenRuleType[] };

type Found = { rule: string; from: string; to: string };

// Runs every rule over one made-up case's src/ (or the real one), and returns
// what broke them. The made-up files import each other by relative paths;
// the real src/ also uses tsconfig.json's shortcuts (@/, @shared/...), which
// dependency-cruiser resolves when given the tsconfig.
async function violationsIn(baseDir: string): Promise<Found[]> {
  const tsConfigFile = join(ROOT, 'tsconfig.json');
  const real = baseDir === ROOT;
  const result = await cruise(
    ['src'],
    {
      baseDir,
      validate: true,
      ruleSet: { forbidden: config.forbidden } as IFlattenedRuleSet,
      tsPreCompilationDeps: true,
      doNotFollow: { path: 'node_modules' },
      ...(real ? { tsConfig: { fileName: tsConfigFile } } : {}),
    },
    {},
    real ? { tsConfig: extractTSConfig(tsConfigFile) } : {},
  );
  const output = result.output as ICruiseResult;
  return output.summary.violations.map((violation) => ({
    rule: violation.rule.name,
    from: violation.from,
    to: violation.to,
  }));
}

// One made-up case: the one forbidden import it holds, as dependency-cruiser
// names it, or none for a case of imports that are allowed.
const CASES: Array<[string, string, Found[]]> = [
  [
    'shared code imports nothing above it',
    'shared-imports-main',
    [
      {
        rule: 'shared-imports-no-other-unit',
        from: 'src/shared/request.ts',
        to: 'src/main/layout.ts',
      },
    ],
  ],
  [
    "upstream's code imports no module and nothing of src/main/",
    'base-imports-main',
    [
      {
        rule: 'base-imports-no-module-or-main',
        from: 'src/base/pages/Welcome.ts',
        to: 'src/main/layout.ts',
      },
    ],
  ],
  [
    "but upstream's start-up file, src/base/app.tsx, sits with src/main/ at the top",
    'base-app-imports-main',
    [],
  ],
  [
    'a module imports nothing of src/main/',
    'module-imports-main',
    [
      {
        rule: 'module-imports-no-main',
        from: 'src/modules/notes/presentation/NotesPage.ts',
        to: 'src/main/layout.ts',
      },
    ],
  ],
  [
    'a module may use upstream components, never a demo page',
    'module-imports-demo-page',
    [
      {
        rule: 'module-uses-only-base-components',
        from: 'src/modules/notes/presentation/NotesPage.ts',
        to: 'src/base/pages/Welcome.ts',
      },
    ],
  ],
  [
    'a module imports no other module, a module made up for this test too',
    'module-imports-module',
    [
      {
        rule: 'modules-apart',
        from: 'src/modules/notes/use-cases/createNote.ts',
        to: 'src/modules/tasks/domain/Task.ts',
      },
    ],
  ],
  [
    'domain/ imports no other layer',
    'domain-imports-use-cases',
    [
      {
        rule: 'domain-imports-no-layer',
        from: 'src/modules/notes/domain/NoteTitle.ts',
        to: 'src/modules/notes/use-cases/createNote.ts',
      },
    ],
  ],
  [
    'use-cases/ imports only domain/',
    'use-cases-import-infra',
    [
      {
        rule: 'use-cases-import-only-domain',
        from: 'src/modules/notes/use-cases/createNote.ts',
        to: 'src/modules/notes/infra/notesApi.ts',
      },
    ],
  ],
  [
    'presentation/ never imports infra/',
    'presentation-imports-infra',
    [
      {
        rule: 'presentation-imports-no-infra-or-main',
        from: 'src/modules/notes/presentation/NotesPage.ts',
        to: 'src/modules/notes/infra/notesApi.ts',
      },
    ],
  ],
  [
    'infra/ never imports presentation/',
    'infra-imports-presentation',
    [
      {
        rule: 'infra-imports-no-presentation-or-main',
        from: 'src/modules/notes/infra/notesApi.ts',
        to: 'src/modules/notes/presentation/NotesPage.ts',
      },
    ],
  ],
  [
    "only src/main/modules.ts imports a module's main/",
    'main-imports-module-main',
    [
      {
        rule: 'module-main-only-from-registry',
        from: 'src/main/index.ts',
        to: 'src/modules/notes/main/index.ts',
      },
    ],
  ],
  ['a module laid out by the rules breaks none', 'module-well-layered', []],
];

describe('the boundary rules (.dependency-cruiser.cjs)', () => {
  for (const [rule, fixture, expected] of CASES) {
    it(`${rule} (tests/architecture/fixtures/${fixture})`, {
      tags: ['WMOD.D3.DV.J3.A2'],
    }, async () => {
      expect(await violationsIn(join(FIXTURES, fixture))).toEqual(expected);
    });
  }

  it('the real src/ breaks none of them', {
    tags: ['WMOD.D3.DV.J3.A1'],
    timeout: 60_000,
  }, async () => {
    expect(await violationsIn(ROOT)).toEqual([]);
  });
});
