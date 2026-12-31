// Unit tests (FU) for the one reader that turns any error from the API into
// something a person can read (plan 4, Step 1; its P4-AD4), so every screen
// shows errors the same way and none invents its own.
//
// Story WACC.D3.US.J4.A1: a broken field rule (400) and a malformed request
// (422) are shown at the field they concern, or above the form; too many
// attempts (429) says when to try again; a server problem (500, 503) says
// "Something went wrong on our side, please try again", with no technical
// detail; nothing shows a stack trace, a JSON body or a bare error code.
import { taggedIt } from '@root/tests/taggedIt';
import { describe, expect } from 'vitest';
import { readableError } from './errors';

const it = taggedIt('WACC.D3.US.J4.A1');

// An error as our API client (axios) rejects with: the response's status,
// body and headers.
function anError(
  status: number,
  data: unknown,
  headers: Record<string, string> = {},
) {
  return Object.assign(new Error(`Request failed with status code ${status}`), {
    response: { status, data, headers },
  });
}

describe('readableError', () => {
  it("gives a 400 the backend's message, at the field it starts with", () => {
    expect(
      readableError(
        anError(400, {
          message: 'Username must be between 5 and 20 characters.',
        }),
      ),
    ).toEqual({
      message: 'Username must be between 5 and 20 characters.',
      fields: { username: 'Username must be between 5 and 20 characters.' },
    });
  });

  it('gives a 409 its message at its field, the phone number included', () => {
    expect(
      readableError(anError(409, { message: 'Phone number already exists.' })),
    ).toEqual({
      message: 'Phone number already exists.',
      fields: { phoneNumber: 'Phone number already exists.' },
    });
  });

  it('gives a message about no field to the whole form', () => {
    expect(
      readableError(anError(401, { message: 'Invalid username or password.' })),
    ).toEqual({ message: 'Invalid username or password.', fields: {} });
  });

  it("gives each field of a 422 its own message, from FastAPI's detail list", () => {
    expect(
      readableError(
        anError(422, {
          detail: [
            { loc: ['body', 'phone_number'], msg: 'Field required' },
            { loc: ['body', 'password'], msg: 'Field required' },
          ],
        }),
      ),
    ).toEqual({
      message: 'Some fields need your attention.',
      fields: { phoneNumber: 'Field required', password: 'Field required' },
    });
  });

  it('says when to try again after too many attempts (429), from Retry-After', () => {
    expect(
      readableError(
        anError(
          429,
          { message: 'Too many attempts. Please try again later.' },
          { 'retry-after': '60' },
        ),
      ),
    ).toEqual({
      message: 'Too many attempts. Please try again later.',
      fields: {},
      retryAfterSeconds: 60,
    });
  });

  it('hides a server problem (500, 503) behind one plain sentence, the 503 with its wait', () => {
    expect(
      readableError(anError(500, '<html>Traceback (most recent call last)')),
    ).toEqual({
      message: 'Something went wrong on our side, please try again.',
      fields: {},
    });
    expect(
      readableError(
        anError(
          503,
          { message: 'Storage unavailable' },
          { 'retry-after': '5' },
        ),
      ),
    ).toEqual({
      message: 'Something went wrong on our side, please try again.',
      fields: {},
      retryAfterSeconds: 5,
    });
  });

  it('says the server could not be reached when there was no answer at all', () => {
    expect(readableError(new Error('Network Error'))).toEqual({
      message:
        'The server could not be reached. Check your connection and try again.',
      fields: {},
    });
  });

  it('never shows a JSON body: an answer with no message gets a plain sentence', () => {
    expect(
      readableError(anError(400, { unexpected: { shape: true } })),
    ).toEqual({
      message: 'Something went wrong on our side, please try again.',
      fields: {},
    });
  });
});
