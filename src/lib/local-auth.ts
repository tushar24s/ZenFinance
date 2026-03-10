export const AUTH_STORAGE_KEY = "zenfinance-auth";
export const USER_EMAIL_STORAGE_KEY = "zenfinance-user-email";
export const AUTH_CHANGE_EVENT = "zenfinance-auth-change";
export const PROFILE_AVATAR_STORAGE_PREFIX = "zenfinance-profile-avatar-v1";
export const PROFILE_AVATAR_CHANGE_EVENT = "zenfinance-profile-avatar-change";
export const ZEN_STATE_STORAGE_PREFIX = "zenfinance-zen-state-v1";

export function normalizeUserEmail(email: string | null | undefined) {
  const normalized = email?.trim().toLowerCase() ?? "";
  return normalized || "guest";
}

export function getStoredUserEmail() {
  if (typeof window === "undefined") {
    return "guest";
  }

  return normalizeUserEmail(localStorage.getItem(USER_EMAIL_STORAGE_KEY));
}

export function emitAuthChange() {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function emitProfileAvatarChange() {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(PROFILE_AVATAR_CHANGE_EVENT));
}

export function setStoredAuth(email: string) {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(AUTH_STORAGE_KEY, "true");
  localStorage.setItem(USER_EMAIL_STORAGE_KEY, normalizeUserEmail(email));
  emitAuthChange();
}

export function clearStoredAuth() {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.removeItem(AUTH_STORAGE_KEY);
  localStorage.removeItem(USER_EMAIL_STORAGE_KEY);
  emitAuthChange();
}

export function getProfileAvatarStorageKey(email?: string | null) {
  return `${PROFILE_AVATAR_STORAGE_PREFIX}:${normalizeUserEmail(email ?? getStoredUserEmail())}`;
}

export function getStoredProfileAvatar(email?: string | null) {
  if (typeof window === "undefined") {
    return null;
  }

  return localStorage.getItem(getProfileAvatarStorageKey(email));
}

export function setStoredProfileAvatar(data: string, email?: string | null) {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(getProfileAvatarStorageKey(email), data);
  emitProfileAvatarChange();
}

export function clearStoredProfileAvatar(email?: string | null) {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.removeItem(getProfileAvatarStorageKey(email));
  emitProfileAvatarChange();
}

export function getZenStateStorageKey(email?: string | null) {
  return `${ZEN_STATE_STORAGE_PREFIX}:${normalizeUserEmail(email ?? getStoredUserEmail())}`;
}
