// Safety net (plan 1, Step 5): the AI Assistant page (WFND.D4.DV.J4.A1),
// whose call to its outside AI service is answered by a fake here, so the
// test never reaches the internet (WFND.D4.DV.J4.A3).
//
// The page sends each message to CHAT_API_URL (src/pages/chatbot/service.ts),
// https://api.x.ant.design/api/big_model_glm-4.5-flash, through Ant Design X's
// OpenAIChatProvider, which reads an OpenAI-style stream of server-sent
// events: lines of `data: {...}` with the reply in choices[0].delta.content,
// ended by `data: [DONE]`.
// Format: https://platform.openai.com/docs/api-reference/chat-streaming
import { expect, expectNoErrorPage, logIn, PAGE_LOAD, test } from './fixtures';

const STORIES = { tag: ['@WFND.D4.DV.J4.A1', '@WFND.D4.DV.J4.A3'] };

// The address the page calls, and the reply the fake sends back.
const CHAT_API = 'https://api.x.ant.design/**';
const FAKE_REPLY = 'Hello from the safety net fake';

// The page calls another origin, so the browser checks CORS: the fake allows
// any origin, and answers the browser's preflight (OPTIONS) request too.
const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
};

test.describe('AI Assistant page', () => {
  test(
    'the chatbot answers with the fake AI service',
    STORIES,
    async ({ context, page }) => {
      // The fake, on the browser context, as the safety-net fixture's block
      // is. Playwright asks the routes registered last first, so this one
      // answers before the fixture's would block the call
      // (https://playwright.dev/docs/api/class-browsercontext#browser-context-route).
      // Not page.route(): since plan 2's Step 2 the fake API's service worker
      // (MSW) passes the page's outside calls on by making them itself, and
      // Playwright shows a service worker's own requests to context.route()
      // only (https://playwright.dev/docs/service-workers, "Network Events
      // and Routing").
      let calls = 0;
      await context.route(CHAT_API, async (route) => {
        if (route.request().method() === 'OPTIONS') {
          return route.fulfill({ status: 204, headers: CORS_HEADERS });
        }
        calls += 1;
        const chunk = JSON.stringify({
          choices: [
            { index: 0, delta: { role: 'assistant', content: FAKE_REPLY } },
          ],
        });
        return route.fulfill({
          status: 200,
          headers: { ...CORS_HEADERS, 'content-type': 'text/event-stream' },
          body: `data: ${chunk}\n\ndata: [DONE]\n\n`,
        });
      });

      await logIn(page, 'admin');
      await page.goto('/chatbot');

      await expect(page).toHaveURL(/\/chatbot$/);
      // 新建对话: "new conversation", the page's button.
      await expect(page.getByText('新建对话')).toBeVisible(PAGE_LOAD);

      // Send a message, as a person does: type it and press Enter.
      // The box's placeholder: "type a message, press Enter to send...".
      const input = page.getByPlaceholder('输入消息，按 Enter 发送...');
      await input.fill('Hello');
      await input.press('Enter');

      await expect(page.getByText(FAKE_REPLY)).toBeVisible(PAGE_LOAD);
      expect(calls, 'messages sent to the fake AI service').toBe(1);
      await expectNoErrorPage(page);
    },
  );
});
