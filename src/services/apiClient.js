import { clearAccessToken, getAccessToken, setAccessToken } from './tokenMemory.js';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');

let refreshPromise = null;
let onUnauthorizedHandler = null;

export function registerUnauthorizedHandler(handler) {
  onUnauthorizedHandler = handler;
}

/**
 * Structured API error parsed from backend `{ error: { code, message, details, requestId } }`.
 */
export class ApiError extends Error {
  constructor(
    status,
    { code = 'API_ERROR', message = 'Request failed', details = [], requestId = null } = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

async function rawFetch(normalizedPath, options = {}) {
  const token = getAccessToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token && !options.skipAuth ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    credentials: 'include',
    ...options,
    headers,
  });

  const payload = await response.json().catch(() => null);
  return { response, payload };
}

/**
 * Refresh the short-lived in-memory access token using the HttpOnly refresh cookie.
 * Uses a single shared promise to prevent concurrent refresh storms.
 */
export async function refreshSessionToken() {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const { response, payload } = await rawFetch('/auth/refresh', {
        method: 'POST',
        skipAuth: true,
      });

      if (!response.ok) {
        clearAccessToken();
        throw new ApiError(response.status, payload?.error || { message: response.statusText });
      }

      const nextToken = payload?.data?.accessToken;
      if (nextToken) {
        setAccessToken(nextToken);
      }
      return payload;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

/**
 * Perform a JSON request against the `/api/v1` backend API.
 * Retries once via `/auth/refresh` on 401 when `retryOnUnauthorized` is enabled.
 * @param {string} path
 * @param {RequestInit & { skipAuth?: boolean, retryOnUnauthorized?: boolean }} [options]
 */
export async function apiRequest(path, options = {}) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const { retryOnUnauthorized = true, ...fetchOptions } = options;

  let { response, payload } = await rawFetch(normalizedPath, fetchOptions);

  const isAuthRefreshOrLogin =
    normalizedPath === '/auth/refresh' ||
    normalizedPath === '/auth/login' ||
    normalizedPath === '/auth/register';

  if (response.status === 401 && retryOnUnauthorized && !isAuthRefreshOrLogin && !fetchOptions.skipAuth) {
    try {
      await refreshSessionToken();
      ({ response, payload } = await rawFetch(normalizedPath, fetchOptions));
    } catch {
      if (onUnauthorizedHandler) {
        onUnauthorizedHandler();
      }
      throw new ApiError(401, payload?.error || { code: 'UNAUTHORIZED', message: 'Session expired.' });
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, payload?.error || { message: response.statusText });
  }

  return payload;
}
