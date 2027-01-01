import { api, ApiError, withQuery } from './api';

const jsonResponse = (status: number, body: unknown) =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, statusText: 'x', json: () => Promise.resolve(body) } as Response);

describe('withQuery', () => {
  it('keeps only defined, non-empty values', () => {
    expect(withQuery('/servers', { page: 2, search: '', status: undefined, provider: 'AWS', flag: false })).toBe(
      '/servers?page=2&provider=AWS&flag=false',
    );
  });

  it('appends to an existing query string and escapes values', () => {
    expect(withQuery('/a?x=1', { q: 'a b&c' })).toBe('/a?x=1&q=a+b%26c');
  });

  it('returns the bare path without params', () => {
    expect(withQuery('/servers', { search: '' })).toBe('/servers');
  });
});

describe('ApiError.friendly', () => {
  it.each([
    [401, /session has expired/],
    [403, /role does not allow/],
    [404, /no longer exists/],
    [429, /Too many requests/],
    [502, /unreachable/],
    [500, /went wrong on the server/],
  ])('explains status %i in plain language', (status, pattern) => {
    expect(new ApiError(status, 'raw').friendly).toMatch(pattern);
  });

  it('lists validation messages for 422 and shows the conflict message for 409', () => {
    expect(new ApiError(422, 'Validation failed', ['name is too short', 'ip is invalid']).friendly).toBe('name is too short · ip is invalid');
    expect(new ApiError(409, 'A resource with the same unique value already exists').friendly).toMatch(/already exists/);
  });
});

describe('api()', () => {
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
  });

  it('calls the same-origin proxy and returns the JSON body', async () => {
    const fetchMock = jest.fn(() => jsonResponse(200, { ok: true }));
    global.fetch = fetchMock as never;
    await expect(api('/projects')).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith('/api/proxy/projects', expect.objectContaining({ method: 'GET' }));
  });

  it('turns an error response into an ApiError carrying status and details', async () => {
    global.fetch = (() => jsonResponse(422, { message: 'Validation failed', errors: ['name must be a string'] })) as never;
    await expect(api('/projects', { method: 'POST', body: {} })).rejects.toMatchObject({
      status: 422,
      details: ['name must be a string'],
    });
  });

  it('maps a network failure to an ApiError with status 0', async () => {
    global.fetch = (() => Promise.reject(new TypeError('offline'))) as never;
    await expect(api('/projects')).rejects.toMatchObject({ status: 0 });
  });

  it('resolves undefined on 204', async () => {
    global.fetch = (() => jsonResponse(204, null)) as never;
    await expect(api('/projects/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});
