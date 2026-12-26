// The app's Link (plan 2, Step 7; Decision 27): React Router's Link, except
// that it draws nothing without an address, as Umi's did
// (@umijs/renderer-react 4.7.27, dist/link.js: `if (!to) return null`,
// commented "compatible with old code"). React Router's would draw a link to
// the current page, which leads nowhere: upstream's workplace page gives six
// shortcuts an empty address and expects them hidden.
//
// Umi's `prefetch` isn't carried over: React Router offers it only in its
// framework mode.
//
// React Router's Link: https://reactrouter.com/api/components/Link
import { forwardRef } from 'react';
import { type LinkProps, Link as RouterLink } from 'react-router';

const Link = forwardRef<HTMLAnchorElement, LinkProps>((props, ref) => {
  // The address as Umi read it: a string, or an object's pathname.
  const address = typeof props.to === 'string' ? props.to : props.to?.pathname;
  if (!address) return null;
  return <RouterLink ref={ref} {...props} />;
});

export default Link;
