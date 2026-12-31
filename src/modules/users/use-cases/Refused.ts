// What the users use cases throw when something is refused (plan 5): each
// field's own message (a translation id, or the backend's words), and one for
// the whole form. A copy of the accounts module's, since modules may not
// import each other (`.dependency-cruiser.cjs`, modules-apart; P5-AD3).
export class Refused extends Error {
  constructor(
    readonly fields: Record<string, string>,
    message = '',
  ) {
    super(message);
    this.name = 'Refused';
  }
}
