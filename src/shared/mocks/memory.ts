// What the fake API remembers between page loads (plan 2, Decision 21).
//
// MSW's handlers run inside the page, so a variable in a handler file starts
// again on every page load. Umi's fake API kept its memory in its server
// instead. To behave as it did (still logged in after a reload, the rules
// table keeping its changes), the handlers keep what they remember in this
// browser's localStorage: each browser has its own, which also lets two
// browsers be logged in as different people at once. Only the handlers read
// it, never the app's own code.

// Every key starts with this, so the fake API's memory is easy to spot (and
// clear) in the browser's developer tools.
const PREFIX = 'fake-api:';

// What's remembered under `name`, or `initial()` the first time, which is then
// remembered too.
export function recall<T>(name: string, initial: () => T): T {
  const saved = localStorage.getItem(PREFIX + name);
  if (saved !== null) return JSON.parse(saved) as T;
  const value = initial();
  remember(name, value);
  return value;
}

export function remember<T>(name: string, value: T) {
  localStorage.setItem(PREFIX + name, JSON.stringify(value));
}
