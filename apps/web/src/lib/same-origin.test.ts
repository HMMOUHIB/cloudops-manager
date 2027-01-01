import { isSameOrigin } from './same-origin';

const headers = (h: Record<string, string>) => ({ get: (k: string) => h[k] ?? null }) as Headers;

describe('isSameOrigin (CSRF defence)', () => {
  it.each([
    [{ host: 'app.io', origin: 'https://app.io' }, true],
    [{ host: 'app.io', origin: 'https://app.io', 'sec-fetch-site': 'same-origin' }, true],
    [{ host: 'app.io' }, true],
    [{ host: 'app.io', origin: 'https://evil.example' }, false],
    [{ host: 'app.io', origin: 'https://app.io.evil.example' }, false],
    [{ host: 'app.io', origin: 'null' }, false],
    [{ host: 'app.io', 'sec-fetch-site': 'cross-site' }, false],
    [{ host: 'app.io', 'sec-fetch-site': 'same-site' }, false],
  ])('%j -> %s', (h, expected) => {
    expect(isSameOrigin(headers(h as Record<string, string>))).toBe(expected);
  });
});
