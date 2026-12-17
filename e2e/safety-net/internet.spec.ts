// Safety net (plan 1, Step 5): the safety net itself never reaches the
// internet (WFND.D4.DV.J4.A3).
import { expect, test } from './fixtures';

const STORY = { tag: '@WFND.D4.DV.J4.A3' };

test.describe('No internet', () => {
  test('a request leaving the machine is blocked', STORY, async ({ page }) => {
    // The login page loads its fonts from Alibaba's servers
    // (mdn.alipayobjects.com). Wait for that request to fail.
    const fontRequest = page.waitForEvent(
      'requestfailed',
      (request) => new URL(request.url()).hostname === 'mdn.alipayobjects.com',
    );
    await page.goto('/user/login');
    const failed = await fontRequest;

    // ERR_INTERNET_DISCONNECTED is the error the safety-net fixture's block
    // gives (route.abort('internetdisconnected')). A real network fault
    // would give another, such as ERR_NAME_NOT_RESOLVED, so only the block
    // can make this pass.
    expect(failed.failure()?.errorText).toBe('net::ERR_INTERNET_DISCONNECTED');
  });
});
