// Unit tests (FU) for our Link (plan 2, Step 7; Decision 27): React Router's
// Link, except that it draws nothing without an address, as Umi's did
// (@umijs/renderer-react 4.7.27, dist/link.js: `if (!to) return null`).
//
// Story WFND.D4.DV.J4.A4: replacing the framework changes nothing a person
// sees by accident. Upstream's workplace page gives six shortcuts an empty
// address, which Umi never drew.
import { taggedIt } from '@root/tests/taggedIt';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect } from 'vitest';
import { render } from 'vitest-browser-react';
import Link from './Link';

// Every test here proves this story, as a Vitest tag (plan 3, Step 4).
const it = taggedIt('WFND.D4.DV.J4.A4');

// Renders the links on a page of their own, inside a router.
async function renderPage(page: React.ReactNode) {
  const router = createMemoryRouter([{ path: '/', element: page }]);
  return render(<RouterProvider router={router} />);
}

describe('Link', () => {
  it("draws React Router's link to its address", async () => {
    const screen = await renderPage(<Link to="/welcome">Welcome</Link>);

    await expect
      .element(screen.getByRole('link', { name: 'Welcome' }))
      .toHaveAttribute('href', '/welcome');
  });

  it('draws a link to an address given as an object', async () => {
    const screen = await renderPage(
      <Link to={{ pathname: '/list', search: '?page=2' }}>List</Link>,
    );

    await expect
      .element(screen.getByRole('link', { name: 'List' }))
      .toHaveAttribute('href', '/list?page=2');
  });

  it('draws nothing when the address is empty, as Umi did', async () => {
    const screen = await renderPage(
      <>
        <Link to="">nowhere</Link>
        <p>the page</p>
      </>,
    );

    await expect.element(screen.getByText('the page')).toBeVisible();
    expect(screen.container.querySelectorAll('a')).toHaveLength(0);
  });
});
