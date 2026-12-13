/**
 * Hold short-lived JWT access token strictly in JavaScript memory.
 * Never persisted to localStorage, sessionStorage, or cookies.
 */
let accessToken = null;

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token || null;
}

export function clearAccessToken() {
  accessToken = null;
}
