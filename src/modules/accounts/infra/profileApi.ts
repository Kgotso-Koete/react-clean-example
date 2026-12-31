// The adapter to the backend's profile routes (plan 3, Step 7): the port the
// use cases declare (ProfileGateway), done with our own `request` over the
// backend's REST API (fastapi-clean-example,
// src/app/base/inbound/http/account/). The infra layer: it imports the use
// cases' port and the domain, never the screens (the boundary rule
// infra-imports-no-presentation-or-main).
//
// It turns the backend's names for the fields (phone_number, created_at…)
// into ours, and its refusals into a ProfileRefused at the field they're
// about: 403 is the current password ("Invalid password."); a 400 or a 409
// names its field in its message ("Username already exists.", "Email must
// be…"). The backend's own message is kept, to be shown as it is.
//
// Each call asks `request` not to show its own error message
// (skipErrorHandler): the page shows the error at its field instead.
import { request } from '@shared/request';
import type { Profile } from '../domain/Profile';
import {
  type ProfileChanges,
  type ProfileField,
  type ProfileGateway,
  ProfileRefused,
} from '../use-cases/ProfileGateway';

const PROFILE = '/api/v1/account/profile/';

// The profile as the backend sends it.
type ProfileJson = {
  id: string;
  username: string;
  email: string;
  phone_number: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  description: string | null;
};

function toProfile(json: ProfileJson): Profile {
  return {
    id: json.id,
    username: json.username,
    email: json.email,
    phoneNumber: json.phone_number,
    role: json.role,
    isActive: json.is_active,
    createdAt: json.created_at,
    updatedAt: json.updated_at,
    description: json.description,
  };
}

// The backend's names for what changed; a field not given isn't sent.
function toBody(changes: ProfileChanges) {
  const body: Record<string, string | null> = {};
  if (changes.username !== undefined) body.username = changes.username;
  if (changes.email !== undefined) body.email = changes.email;
  if (changes.phoneNumber !== undefined) {
    body.phone_number = changes.phoneNumber;
  }
  if (changes.description !== undefined) {
    body.description = changes.description;
  }
  if (changes.currentPassword !== undefined) {
    body.current_password = changes.currentPassword;
  }
  return body;
}

// Which field a 400 or 409 is about, from the backend's message, which
// starts with the field's name.
const FIELD_BY_MESSAGE: Array<[RegExp, ProfileField]> = [
  [/^username/i, 'username'],
  [/^email/i, 'email'],
  [/^phone/i, 'phoneNumber'],
  [/^description/i, 'description'],
];

// A refusal at its field, or the error as it came when it isn't one.
function refusalFrom(error: any): unknown {
  const status: number | undefined = error?.response?.status;
  const message: unknown = error?.response?.data?.message;
  if (typeof message !== 'string') return error;
  if (status === 403) return new ProfileRefused('currentPassword', message);
  if (status === 400 || status === 409) {
    const found = FIELD_BY_MESSAGE.find(([pattern]) => pattern.test(message));
    if (found) return new ProfileRefused(found[1], message);
  }
  return error;
}

export const profileApi: ProfileGateway = {
  async getMine() {
    const json = await request<ProfileJson>(PROFILE, {
      method: 'GET',
      skipErrorHandler: true,
    });
    return toProfile(json);
  },

  async updateMine(changes) {
    try {
      const json = await request<ProfileJson>(PROFILE, {
        method: 'PATCH',
        data: toBody(changes),
        skipErrorHandler: true,
      });
      return toProfile(json);
    } catch (error) {
      throw refusalFrom(error);
    }
  },
};
