// The accounts module's texts (plan 3, Step 7), in English. The registry adds
// them to every language the app has, English where a language has none of
// its own yet (src/main/registry.ts, mergeMessages); plan 8 settles the
// languages.
export const accountsMessagesEnUS: Record<string, string> = {
  // The menu item's title: the route's name, my-profile.
  'menu.my-profile': 'My profile',

  'accounts.profile.title': 'My profile',
  'accounts.profile.username': 'Username',
  'accounts.profile.email': 'Email',
  'accounts.profile.phoneNumber': 'Phone number',
  'accounts.profile.description': 'Description',
  'accounts.profile.noDescription': 'No description',
  'accounts.profile.role': 'Role',
  'accounts.profile.createdAt': 'Created',
  'accounts.profile.updatedAt': 'Last changed',
  'accounts.profile.edit': 'Edit',
  'accounts.profile.save': 'Save',
  'accounts.profile.cancel': 'Cancel',
  'accounts.profile.removeDescription': 'Remove description',
  'accounts.profile.currentPassword': 'Current password',
  'accounts.profile.currentPasswordHelp': 'Needed only to change your email.',
  'accounts.profile.saved': 'Your profile is saved.',
  'accounts.profile.loadFailed': 'Your profile could not be loaded.',

  // The rules' problems (domain/), the backend's words.
  'accounts.username.length': 'A username is 5 to 20 characters.',
  'accounts.username.characters':
    'A username can only contain letters, digits, dots (.), hyphens (-) and underscores (_).',
  'accounts.username.start': 'A username starts with a letter or a digit.',
  'accounts.username.end': 'A username ends with a letter or a digit.',
  'accounts.username.consecutive':
    'A username has no two special characters in a row, such as .., -- or __.',
  'accounts.email.length': 'An email is 1 to 254 characters.',
  'accounts.email.format': 'Enter an email address, such as name@example.com.',
  'accounts.description.length': 'A description is at most 1000 characters.',
  'accounts.description.blank':
    'A description can’t be blank: use "Remove description" to have none.',
  'accounts.password.needed':
    'Enter your current password to change your email.',

  // Signing up (plan 4, Step 4).
  'accounts.signUp.title': 'Create your account',
  'accounts.signUp.submit': 'Sign up',
  'accounts.signUp.done': 'Your account is ready.',
  'accounts.logIn.title': 'Log in',
  // Logging in (plan 4, Step 5).
  'accounts.logIn.identifier': 'Username or email',
  'accounts.logIn.noAccount': 'No account yet?',
  'accounts.logIn.identifierNeeded': 'Enter your username or email.',
  'accounts.logIn.passwordNeeded': 'Enter your password.',
  'accounts.logIn.sessionEnded': 'Your session has ended. Please log in again.',
  // Changing the password (plan 4, Step 7).
  'menu.my-password': 'My password',
  'accounts.password.title': 'Change your password',
  'accounts.password.new': 'New password',
  'accounts.password.again': 'New password again',
  'accounts.password.submit': 'Change password',
  'accounts.password.mismatch': 'The two new passwords differ.',
  'accounts.logIn.passwordChanged':
    'Your password is changed. Please log in again.',
  'accounts.tryAgainIn': 'Try again in {seconds} seconds.',
  'accounts.password.label': 'Password',
  // Each field's rule, shown before anything is typed.
  'accounts.username.rule':
    '5 to 20 letters, digits, dots, hyphens or underscores, starting and ending with a letter or digit.',
  'accounts.email.rule': 'Such as name@example.com.',
  'accounts.phoneNumber.rule':
    'A South African mobile number, such as 0821000016 or 27821000016.',
  // ICU message format reads braces as a placeholder; written in apostrophes,
  // '{}', they show as braces.
  'accounts.password.rule':
    "12 to 128 characters, with a letter, a digit and one of !@#$%^&*()_+-=[]'{}'|;:,.<>?",
  // The rules' problems (domain/).
  'accounts.password.length': 'A password is 12 to 128 characters.',
  'accounts.password.letter': 'A password needs a letter.',
  'accounts.password.digit': 'A password needs a digit.',
  'accounts.password.special':
    "A password needs one of !@#$%^&*()_+-=[]'{}'|;:,.<>?",
  'accounts.phoneNumber.format':
    'Enter a South African mobile number, such as 0821000016.',
};
