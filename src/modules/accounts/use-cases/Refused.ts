// A request refused, with what to show at each field and above the form
// (plan 4, Step 4): by the domain's rules before anything is sent (each
// field's text is then a translation id, such as 'accounts.username.length'),
// or by the backend (its own words, as src/shared/errors.ts reads them). The
// shape of src/shared/errors.ts's ReadableError, so an adapter turns one into
// the other in a line.
export class Refused extends Error {
  constructor(
    readonly fields: Record<string, string>,
    message = '',
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = 'Refused';
  }
}
