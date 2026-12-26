// Vite builds and serves the app (plan 2, Step 7; Decision 1), in place of
// Umi and its bundler. It does what config/config.ts asked of Umi:
//
// - the `@` (src/) and `@root` (the project folder) shortcuts;
// - Markdown files imported as their text, for the Welcome page's cheat
//   sheets (Umi's md-raw-loader; vitest.config.ts has the same loader);
// - Tailwind (Umi's `tailwindcss: {}`); Less needs only the `less` package;
// - the settings Umi passed to the app through `define`, read when the app is
//   built: the API's address (Decision 22), whether the fake API runs, CI,
//   the commit, and the versions the footer shows (Decision 24: Vite and
//   React Router where Umi and Utoo were).
//
// Vite: https://vite.dev/config/
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// A package's version, from its package.json in the image's node_modules.
const versionOf = (file: string) =>
  JSON.parse(readFileSync(file, 'utf-8')).version as string;

// The commit, as config/config.ts found it: COMMIT_HASH, Cloudflare Pages'
// variable, or git (the image has git, and the shared project folder brings
// .git); empty when none answers.
const commitHash =
  process.env.COMMIT_HASH ||
  process.env.CF_PAGES_COMMIT_SHA ||
  (() => {
    try {
      return execSync('git rev-parse HEAD', {
        stdio: ['ignore', 'pipe', 'ignore'],
        encoding: 'utf-8',
      }).trim();
    } catch {
      return '';
    }
  })();

// Upstream's Markdown imported as a string, as Umi's loader did.
const markdownAsText: Plugin = {
  name: 'md-raw-loader',
  transform(code, id) {
    if (!id.endsWith('.md')) return null;
    return { code: `export default ${JSON.stringify(code)};`, map: null };
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), markdownAsText],
  resolve: {
    alias: {
      '@': join(__dirname, 'src'),
      '@root': __dirname,
    },
  },
  define: {
    'process.env.API_URL': JSON.stringify(process.env.API_URL ?? ''),
    'process.env.MOCK': JSON.stringify(process.env.MOCK ?? ''),
    'process.env.CI': JSON.stringify(process.env.CI ?? ''),
    'process.env.COMMIT_HASH': JSON.stringify(commitHash),
    __APP_VERSION__: JSON.stringify(versionOf('package.json')),
    __VITE_VERSION__: JSON.stringify(
      versionOf(require.resolve('vite/package.json')),
    ),
    __REACT_ROUTER_VERSION__: JSON.stringify(
      versionOf(require.resolve('react-router/package.json')),
    ),
  },
  // Reachable from outside the container, on Vite's own default port, 5173,
  // which the backend doesn't use; Umi's 8000 is the backend's API
  // (Decision 22). strictPort: fail rather than quietly move to another port,
  // which docker-compose.yml and Playwright wouldn't find.
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
  },
});
