// The port the account's use cases declare (plan 4): what they need from the
// backend's account routes, without saying how. The infra layer's adapter,
// infra/accountApi.ts, does it over the REST API; a test does it with a fake.
// It grows step by step: signing up (Step 4), then logging in and out
// (Step 5) and the password (Step 7). Each rejects with Refused when the
// backend refuses.

// Signing up's four fields, the email already trimmed and lowercased.
export type NewAccount = {
  username: string;
  email: string;
  phoneNumber: string;
  password: string;
};

export type AccountGateway = {
  // Creates the account; starts no session (the backend only does at login).
  signUp(account: NewAccount): Promise<void>;
  // Starts a session; `identifier` is the username or the email (plan 4,
  // Step 5).
  logIn(identifier: string, password: string): Promise<void>;
  // Ends this browser's session.
  logOut(): Promise<void>;
  // Changes the password; the backend then ends every session the person
  // has, this one included (plan 4, Step 7).
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
};
