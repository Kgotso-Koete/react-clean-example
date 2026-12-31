// The one reader that turns any error from the API into something a person can
// read (plan 4, Step 1; P4-AD4; WACC.D3.US.J4.A1): every screen of every
// module uses it, so errors look the same everywhere and no screen shows a
// stack trace, a JSON body or a bare error code. Shared code: it knows the
// backend's error shapes, not any screen.
//
// The backend's shapes (fastapi-clean-example, read 2026-12-31): its own
// errors are `{ "message": "..." }`; FastAPI's malformed-request error (422)
// is `{ "detail": [{ "loc": ["body", "<field>"], "msg": "..." }] }`; too many
// attempts (429) and a busy service (503) carry `Retry-After`, in seconds.

// What a screen shows: one message for the whole form, and each field's own,
// by our names for the fields (phoneNumber, not phone_number). `fields` is
// empty when the error concerns no field.
export type ReadableError = {
  message: string;
  fields: Record<string, string>;
  // Set when the backend says when to try again (429, 503).
  retryAfterSeconds?: number;
};

const SERVER_PROBLEM = 'Something went wrong on our side, please try again.';
const NO_ANSWER =
  'The server could not be reached. Check your connection and try again.';
const FIELDS_NEED_ATTENTION = 'Some fields need your attention.';

// Which field a backend message is about: its messages start with the
// field's name ("Username must be…", "Phone number already exists.",
// "PhoneNumber must be…").
const FIELD_BY_MESSAGE: Array<[RegExp, string]> = [
  [/^username\b/i, 'username'],
  [/^email\b/i, 'email'],
  [/^phone ?number\b/i, 'phoneNumber'],
  [/^password\b/i, 'password'],
  [/^description\b/i, 'description'],
];

// snake_case to camelCase: phone_number to phoneNumber.
const camelCase = (name: string) =>
  name.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());

function retryAfterOf(headers: unknown): number | undefined {
  const value = (headers as Record<string, string> | undefined)?.[
    'retry-after'
  ];
  const seconds = Number(value);
  return value !== undefined && Number.isFinite(seconds) ? seconds : undefined;
}

export function readableError(error: unknown): ReadableError {
  const response = (error as { response?: any })?.response;
  if (!response) return { message: NO_ANSWER, fields: {} };

  const { status, data, headers } = response;
  const retryAfterSeconds = retryAfterOf(headers);
  const withWait = (readable: ReadableError): ReadableError =>
    retryAfterSeconds === undefined
      ? readable
      : { ...readable, retryAfterSeconds };

  if (status >= 500) return withWait({ message: SERVER_PROBLEM, fields: {} });

  if (status === 422 && Array.isArray(data?.detail)) {
    const fields: Record<string, string> = {};
    for (const item of data.detail) {
      const name = item?.loc?.at?.(-1);
      if (typeof name === 'string' && typeof item.msg === 'string') {
        fields[camelCase(name)] = item.msg;
      }
    }
    return { message: FIELDS_NEED_ATTENTION, fields };
  }

  const message = data?.message;
  if (typeof message !== 'string') {
    return withWait({ message: SERVER_PROBLEM, fields: {} });
  }
  const field = FIELD_BY_MESSAGE.find(([pattern]) => pattern.test(message));
  return withWait({
    message,
    fields: field ? { [field[1]]: message } : {},
  });
}
