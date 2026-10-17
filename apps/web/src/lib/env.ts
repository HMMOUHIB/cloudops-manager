// Server-side only (route handlers). The browser never talks to the API directly: it calls the Next.js
// origin, and these handlers forward to the API using the internal address (Docker: http://api:4000).
export const API_URL = (process.env.API_INTERNAL_URL ?? 'http://localhost:4000').replace(/\/$/, '');
export const TOKEN_COOKIE = 'cloudops_token';
export const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';
