// The boundary rules (plan 3, Step 3; Decision 6): which part of src/ may
// import which, checked by dependency-cruiser on the files each import really
// reaches, not on the text of the import. `make check` runs them over src/,
// and fails naming the importing file, the imported file and the rule
// (WMOD.D3.DV.J3.A1); tests/architecture/boundaries.test.ts proves each rule
// against a small made-up set of files holding one forbidden import
// (WMOD.D3.DV.J3.A2). The frontend's twin of the backend's import-linter
// contracts (its plan 16).
//
// src/ holds four units (plan 3, Decisions 3 to 5):
//   base/     upstream's code, untouched; its pages are demos, its components
//             a library
//   shared/   our technical code with no business meaning (the API client,
//             the language engine, the fake API's engine)
//   modules/  our features, one folder per module, each with the same layers:
//             domain/, use-cases/, infra/, presentation/, main/ (Decision 9)
//   main/     the part that puts the app together; nothing imports it, except
//             upstream's own start-up file, src/base/app.tsx, which sits with
//             it at the top (Decision 4)
//
// A rule's `from` and `to` are regular expressions on paths from the
// project's root. `$1` reuses what the first group of `from` captured, the
// module's name, so one rule covers every module, including one added later
// (https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md#group-matching---an-example-matching-peer-folders).
//
// Rules reference: https://github.com/sverweij/dependency-cruiser/blob/main/doc/rules-reference.md

// A test file puts real pieces together to test them (an integration test of
// a screen uses its real adapter, as the module's main/ does), so the layer
// rules leave test files out; the rules between units still hold for them.
const TEST_FILE = '\\.test\\.tsx?$';

module.exports = {
  forbidden: [
    // 1. Between units.
    {
      name: 'shared-imports-no-other-unit',
      comment:
        'WMOD.D3.DV.J3.A1: src/shared/ is the bottom unit; it imports none of src/base/, src/modules/ and src/main/. Hand it what it needs at start-up instead (plan 3, Step 2).',
      severity: 'error',
      from: { path: '^src/shared/' },
      to: { path: '^src/(base|modules|main)/' },
    },
    {
      name: 'base-imports-no-module-or-main',
      comment:
        "WMOD.D3.DV.J3.A1: upstream's code (src/base/) imports no module and nothing of src/main/; only its start-up file, src/base/app.tsx, sits with src/main/ at the top (plan 3, Decision 4).",
      severity: 'error',
      from: { path: '^src/base/', pathNot: '^src/base/app\\.tsx$' },
      to: { path: '^src/(modules|main)/' },
    },
    {
      name: 'module-imports-no-main',
      comment:
        'WMOD.D3.DV.J3.A1: a module imports nothing of src/main/, the part that puts the app together; the app imports the module, never the other way.',
      severity: 'error',
      from: { path: '^src/modules/' },
      to: { path: '^src/main/' },
    },
    // 2. No demo pages in a module.
    {
      name: 'module-uses-only-base-components',
      comment:
        "WMOD.D3.DV.J3.A1: a module may use upstream's components (src/base/components/), never the rest of src/base/, so hiding the demo pages is always safe (plan 3, Decision 1).",
      severity: 'error',
      from: { path: '^src/modules/' },
      to: { path: '^src/base/', pathNot: '^src/base/components/' },
    },
    // 3. Modules apart.
    {
      name: 'modules-apart',
      comment:
        "WMOD.D3.DV.J3.A1: a module imports no other module. A module's public surface for others waits until a second module needs one (plan 6).",
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: { path: '^src/modules/', pathNot: '^src/modules/$1/' },
    },
    // 4. The layers inside every module (plan 3, Decision 9): domain at the
    // bottom, then use-cases, then infra and presentation side by side, then
    // main, which wires them.
    {
      name: 'domain-imports-no-layer',
      comment:
        "WMOD.D3.DV.J3.A1: a module's domain/ (its rules: value objects, entities) imports none of its other layers.",
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/domain/', pathNot: TEST_FILE },
      to: { path: '^src/modules/$1/(use-cases|infra|presentation|main)/' },
    },
    {
      name: 'use-cases-import-only-domain',
      comment:
        "WMOD.D3.DV.J3.A1: a module's use-cases/ import only its domain/; what they need from outside comes through a port (an interface) they declare.",
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/use-cases/', pathNot: TEST_FILE },
      to: { path: '^src/modules/$1/(infra|presentation|main)/' },
    },
    {
      name: 'infra-imports-no-presentation-or-main',
      comment:
        "WMOD.D3.DV.J3.A1: a module's infra/ (its adapters, such as the API calls) imports only its use-cases/ and domain/.",
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/infra/', pathNot: TEST_FILE },
      to: { path: '^src/modules/$1/(presentation|main)/' },
    },
    {
      name: 'presentation-imports-no-infra-or-main',
      comment:
        "WMOD.D3.DV.J3.A1: a module's presentation/ (its screens) imports only its use-cases/ and domain/; it is handed its adapters by main/.",
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/presentation/', pathNot: TEST_FILE },
      to: { path: '^src/modules/$1/(infra|main)/' },
    },
    {
      name: 'module-main-only-from-registry',
      comment:
        "WMOD.D3.DV.J3.A1: only src/main/modules.ts, the registry, imports a module's main/ (plan 3, Decision 10), so a module is wired in at exactly one place.",
      severity: 'error',
      from: {
        path: '^src/',
        pathNot: ['^src/main/modules\\.ts$', '^src/modules/', TEST_FILE],
      },
      to: { path: '^src/modules/[^/]+/main/' },
    },
  ],
  options: {
    // Type-only imports count too: a type from the wrong layer is still a tie.
    tsPreCompilationDeps: true,
    // Resolves tsconfig.json's shortcuts (@/, @shared/, @main/, @modules/).
    tsConfig: { fileName: 'tsconfig.json' },
    // Packages are outside the rules; don't read inside them.
    doNotFollow: { path: 'node_modules' },
  },
};
