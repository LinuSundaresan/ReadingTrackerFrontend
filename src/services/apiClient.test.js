import { describe, expect, it } from 'vitest';
import { resolveApiBaseUrl, resolveSocketUrl } from './apiClient.js';

describe('apiClient environment URL resolution', () => {
  it('defaults to local Vite proxy paths when env vars are unset or empty', () => {
    expect(resolveApiBaseUrl({})).toBe('/api/v1');
    expect(resolveSocketUrl({})).toBe('/');
    expect(resolveApiBaseUrl({ VITE_API_URL: '   ', VITE_API_BASE_URL: '' })).toBe('/api/v1');
    expect(resolveSocketUrl({ VITE_API_URL: '   ', VITE_API_BASE_URL: '' })).toBe('/');
  });

  it('derives both REST /api/v1 and Socket.IO origin from VITE_API_URL', () => {
    expect(resolveApiBaseUrl({ VITE_API_URL: 'https://readingtrackerserver.onrender.com' })).toBe(
      'https://readingtrackerserver.onrender.com/api/v1',
    );
    expect(resolveApiBaseUrl({ VITE_API_URL: 'https://readingtrackerserver.onrender.com/' })).toBe(
      'https://readingtrackerserver.onrender.com/api/v1',
    );
    expect(
      resolveApiBaseUrl({ VITE_API_URL: 'https://readingtrackerserver.onrender.com/api/v1/' }),
    ).toBe('https://readingtrackerserver.onrender.com/api/v1');

    expect(resolveSocketUrl({ VITE_API_URL: 'https://readingtrackerserver.onrender.com/' })).toBe(
      'https://readingtrackerserver.onrender.com',
    );
    expect(
      resolveSocketUrl({ VITE_API_URL: 'https://readingtrackerserver.onrender.com/api/v1' }),
    ).toBe('https://readingtrackerserver.onrender.com');
  });

  it('supports legacy VITE_API_BASE_URL fallback cleanly', () => {
    expect(resolveApiBaseUrl({ VITE_API_BASE_URL: '/api/v1/' })).toBe('/api/v1');
    expect(resolveSocketUrl({ VITE_API_BASE_URL: '/api/v1' })).toBe('/');
    expect(
      resolveApiBaseUrl({ VITE_API_BASE_URL: 'https://readingtrackerserver.onrender.com/api/v1/' }),
    ).toBe('https://readingtrackerserver.onrender.com/api/v1');
    expect(
      resolveSocketUrl({ VITE_API_BASE_URL: 'https://readingtrackerserver.onrender.com/api/v1' }),
    ).toBe('https://readingtrackerserver.onrender.com');
  });
});
