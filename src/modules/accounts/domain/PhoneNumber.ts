// A phone number's rule (plan 4, Step 3): a South African mobile number, as
// the stories give it (WACC.D1.VI.J1.A1): ten digits starting with 0, such
// as 0821000016, or eleven starting with the country's 27, such as
// 27821000016. The backend checks it fully (its 400 is shown at the field);
// this refuses what's plainly not one before anything is sent. A translation
// id (the module's main/messages.ts).
const SOUTH_AFRICAN_MOBILE = /^(0\d{9}|27\d{9})$/;

export function phoneNumberProblem(value: string): string | undefined {
  return SOUTH_AFRICAN_MOBILE.test(value)
    ? undefined
    : 'accounts.phoneNumber.format';
}
