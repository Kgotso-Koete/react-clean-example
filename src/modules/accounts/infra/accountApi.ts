// The adapter to the backend's account routes (plan 4): the port the
// account's use cases declare (AccountGateway), done with our own `request`
// over the backend's REST API (fastapi-clean-example,
// src/app/base/inbound/http/account/). It turns our names for the fields into
// the backend's, and any refusal into a Refused, read by the one shared
// reader (src/shared/errors.ts), so its messages read the same as every
// other screen's. Each call asks `request` not to show its own error message
// (skipErrorHandler): the page shows it at its field instead.
import { readableError } from '@shared/errors';
import { request } from '@shared/request';
import type { AccountGateway } from '../use-cases/AccountGateway';
import { Refused } from '../use-cases/Refused';

const ACCOUNT = '/api/v1/account';

// Runs a call, turning a refusal into a Refused.
async function refusedAs<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    const readable = readableError(error);
    throw new Refused(
      readable.fields,
      readable.message,
      readable.retryAfterSeconds,
    );
  }
}

export const accountApi: AccountGateway = {
  async signUp(account) {
    await refusedAs(() =>
      request(`${ACCOUNT}/signup/`, {
        method: 'POST',
        data: {
          username: account.username,
          email: account.email,
          phone_number: account.phoneNumber,
          password: account.password,
        },
        skipErrorHandler: true,
      }),
    );
  },

  // POST /api/v1/account/login/: sets the session cookie, and answers with a
  // fresh CSRF token, which our client takes (src/shared/request.ts).
  async logIn(identifier, password) {
    await refusedAs(() =>
      request(`${ACCOUNT}/login/`, {
        method: 'POST',
        data: { identifier, password },
        skipErrorHandler: true,
      }),
    );
  },

  // PUT /api/v1/account/password/: 204, and every session of the person
  // ends. A wrong current password is the backend's 403, "Invalid password.",
  // shown at the current password's field (WACC.D2.US.J3.A1); a new one equal
  // to the current one is its 400, shown above the form.
  async changePassword(currentPassword, newPassword) {
    try {
      await request(`${ACCOUNT}/password/`, {
        method: 'PUT',
        data: { current_password: currentPassword, new_password: newPassword },
        skipErrorHandler: true,
      });
    } catch (error) {
      const readable = readableError(error);
      const status = (error as { response?: { status?: number } })?.response
        ?.status;
      const fields =
        status === 403
          ? { currentPassword: readable.message }
          : readable.fields;
      throw new Refused(fields, readable.message, readable.retryAfterSeconds);
    }
  },

  // DELETE /api/v1/account/logout/: 204, the session ended.
  async logOut() {
    await refusedAs(() =>
      request(`${ACCOUNT}/logout/`, {
        method: 'DELETE',
        skipErrorHandler: true,
      }),
    );
  },
};
