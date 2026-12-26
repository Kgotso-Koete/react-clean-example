// End-to-end tests (FE) for the files the app serves itself instead of an
// outside server (plan 2, Step 7; WSEC.D5.T12, Decisions 28 to 30): upstream's
// logo, from its own public/logo.svg, the monitor page's world map, from
// world-atlas copied into public/maps/ in place of cdn.jsdelivr.net, and the
// AlibabaSans font, copied into public/fonts/ (Decision 30).
//
// Story WSEC.D5.DV.J1.A1: upstream's fonts, logo, pictures, badges and map
// data are served by the app itself, never by an outside server. Ant
// Design's pictures and the badges wait for a plan of their own (Decision 29).
import { expect, logIn, PAGE_LOAD, test } from './fixtures';

const STORY = { tag: '@WSEC.D5.DV.J1.A1' };

test.describe('Files the app serves itself', () => {
  test(
    "the layout's logo is the app's own, and draws with the internet blocked",
    STORY,
    async ({ page }) => {
      await logIn(page, 'admin');
      await page.goto('/welcome');

      // The logo at the top left of the layout, beside the title.
      const logo = page.locator('header img').first();
      await expect(logo).toHaveAttribute('src', '/logo.svg', PAGE_LOAD);
      // Drawn: a picture that failed to load has no natural width.
      await expect
        .poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    },
  );

  test(
    'the monitor page loads the world map from the app itself, never from jsDelivr',
    STORY,
    async ({ page, context }) => {
      const asked: string[] = [];
      context.on('request', (request) => asked.push(request.url()));
      await logIn(page, 'admin');

      const worldMap = page.waitForResponse((response) =>
        response.url().endsWith('/maps/countries-110m.json'),
      );
      await page.goto('/dashboard/monitor');

      // The app's own copy answered...
      expect((await worldMap).status()).toBe(200);
      // ...and no request went to jsDelivr.
      expect(asked.filter((url) => url.includes('cdn.jsdelivr.net'))).toEqual(
        [],
      );
    },
  );

  test(
    "upstream's AlibabaSans font loads from the app itself, with the internet blocked",
    STORY,
    async ({ page, context }) => {
      const asked: string[] = [];
      context.on('request', (request) => asked.push(request.url()));
      await page.goto('/user/login');
      await expect(
        page.getByRole('button', { name: /登 录|Login/ }),
      ).toBeVisible(PAGE_LOAD);

      // src/global.less declares five weights of the font (300 to 700). A
      // browser only downloads a weight a page uses, so ask for every one
      // (FontFace.load(), https://developer.mozilla.org/docs/Web/API/FontFace/load)
      // and read back each one's status. The safety net blocks the internet,
      // so 'loaded' is only possible if the app serves the files itself; a
      // file on an outside server ends as 'error'.
      const statuses = await page.evaluate(async () => {
        const faces = [...document.fonts].filter(
          (face) => face.family.replace(/["']/g, '') === 'AlibabaSans',
        );
        await Promise.all(faces.map((face) => face.load().catch(() => null)));
        return faces.map((face) => `${face.weight} ${face.status}`);
      });

      expect(statuses).toEqual([
        '300 loaded',
        '400 loaded',
        '500 loaded',
        '600 loaded',
        '700 loaded',
      ]);
      // ...and no font file was asked of Alibaba's servers.
      expect(
        asked.filter(
          (url) => url.includes('alipayobjects.com') && url.endsWith('.woff2'),
        ),
      ).toEqual([]);
    },
  );
});
