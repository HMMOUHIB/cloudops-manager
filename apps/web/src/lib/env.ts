// Server-side only (route handlers). The browser never talks to the API directly: it calls the Next.js
// origin, and these handlers forward to the API using the internal address (Docker: http://api:4000).
export const API_URL = (process.env.API_INTERNAL_URL ?? 'http://localhost:4000').replace(/\/$/, '');
export const TOKEN_COOKIE = 'cloudops_token';
// Secure by default in production: a hosted deployment that forgets the variable must not send the session over
// plain HTTP. Set COOKIE_SECURE=false only to run the production build on http://localhost.
export const COOKIE_SECURE = process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : process.env.NODE_ENV === 'production';
