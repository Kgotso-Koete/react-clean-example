import { join } from 'node:path';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { appDefines } from './config/settings';
import { storyIds } from './tests/stories';

export default defineConfig({
  plugins: [
    {
      name: 'vitest-md-raw-loader',
      transform(code, id) {
        if (!id.endsWith('.md')) {
          return null;
        }
        return {
          code: `export default ${JSON.stringify(String(code))};`,
          map: null,
        };
      },
    },
  ],
  // The settings the app reads as process.env.X are swapped for their values
  // when it's built (vite.config.ts's `define`); the tests' browser has no
  // `process`, so Vitest swaps them the same way (react-clean-example, plan
  // 2, Step 3). An unset one becomes '', and the app's default applies.
  // Always the defaults, never the environment's: `make check` and
  // `make test-file` run in a container that reads .env, so a developer's
  // .secrets (MOCK=none, an API_URL) would otherwise change what the tests
  // see (2026-12-31). config/settings.test.ts proves a set value gets through.
  define: appDefines({}),
  resolve: {
    // The same shortcuts as vite.config.ts (plan 3, Steps 1 and 2).
    alias: {
      '@shared': join(__dirname, 'src/shared'),
      '@main': join(__dirname, 'src/main'),
      '@modules': join(__dirname, 'src/modules'),
      '@': join(__dirname, 'src/base'),
      '@root': join(__dirname),
    },
  },
  test: {
    // The groups of tests (Vitest's projects, https://vitest.dev/guide/projects),
    // since plan 3's Step 3. Each names its own files; the root names none,
    // because Vitest would merge a root `include` into every group's list
    // instead of replacing it (plan 3, finding 15). `--project <name>` runs
    // one group.
    projects: [
      {
        extends: true,
        test: {
          // Unit tests (FU), in a real, headless Chromium, as every Vitest
          // test ran before plan 3. A test's kind is in its name (plan 3,
          // Decision 8): `*.int.test.ts(x)` is an integration test, any other
          // `*.test.ts(x)` a unit test.
          name: 'unit',
          include: ['src/**/*.{test,spec}.{ts,tsx}'],
          exclude: ['node_modules', 'dist', 'src/**/*.int.test.{ts,tsx}'],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: 'chromium' }],
          },
          setupFiles: ['./tests/setupTests.ts'],
        },
      },
      {
        extends: true,
        test: {
          // Integration tests (FI): a screen with its real use cases and
          // adapters, the API answered by the fake API, in the browser.
          // `make test-docker` runs them; `make check` doesn't (plan 3,
          // Step 4; WMOD.D4.DV.J4.A2).
          name: 'integration',
          include: ['src/**/*.int.test.{ts,tsx}'],
          // One file at a time (plan 4, Step 5): each starts MSW's worker for
          // its fake API, and the browser has one service worker for the
          // page's address, so one file stopping it stopped another's answers
          // mid-test.
          fileParallelism: false,
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: 'chromium' }],
          },
          setupFiles: ['./tests/setupTests.ts'],
        },
      },
      {
        extends: true,
        test: {
          // The boundary rules' tests (FU), in Node: dependency-cruiser reads
          // files from disk, which a test in the browser can't (plan 3,
          // Step 3). Only the files directly in tests/architecture/: its
          // fixtures/ hold made-up code, never tests. Also the settings
          // loader's tests (config/settings.test.ts, Step 6), which run in
          // Node as the loader does when Vite builds the app.
          name: 'architecture',
          include: ['tests/architecture/*.test.ts', 'config/*.test.ts'],
          environment: 'node',
        },
      },
    ],
    // Every story ID in docs/plans/user-stories/ is a tag a test may carry,
    // and no other: with strictTags (Vitest's default), a mistyped ID fails
    // its file before any test runs (plan 3, Decision 7).
    tags: storyIds().map((name) => ({ name })),
    strictTags: true,
    // Vitest's own output, then each story's unit (FU) and integration (FI)
    // counts (WFND.D2.DV.J2.A4).
    reporters: ['default', './tests/reporters/story-counts.ts'],
    globals: true,
    exclude: ['node_modules', 'dist'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/base/services/ant-design-pro/**',
        'src/**/*.d.ts',
        'src/**/index.style.ts',
      ],
    },
    passWithNoTests: true,
    testTimeout: 15000,
  },
});
