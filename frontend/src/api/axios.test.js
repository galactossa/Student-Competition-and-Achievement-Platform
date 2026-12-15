import axios from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import api, {
  ACCESS_TOKEN_KEY,
  clearAuthToken,
  REFRESH_TOKEN_KEY,
  setAuthToken
} from './axios';

function unauthorized(config) {
  const response = {
    data: {},
    status: 401,
    statusText: 'Unauthorized',
    headers: {},
    config
  };
  return Promise.reject(new axios.AxiosError(
    'Unauthorized',
    axios.AxiosError.ERR_BAD_REQUEST,
    config,
    null,
    response
  ));
}

function successful(config) {
  return Promise.resolve({
    data: { ok: true },
    status: 200,
    statusText: 'OK',
    headers: {},
    config
  });
}

describe('API authentication response interceptor', () => {
  afterEach(() => {
    clearAuthToken();
    window.removeEventListener('scap:auth-expired', onAuthExpired);
    onAuthExpired.mockClear();
    vi.restoreAllMocks();
  });

  const onAuthExpired = vi.fn();

  it('preserves the session when refresh is temporarily unavailable', async () => {
    setAuthToken('expired-access', 'valid-refresh', { id: 1 });
    window.addEventListener('scap:auth-expired', onAuthExpired);
    vi.spyOn(axios, 'post').mockRejectedValue({ response: { status: 503 } });

    const error = await api.get('/protected', { adapter: unauthorized }).catch((requestError) => requestError);

    expect(error.config._refreshUnavailable).toBe(true);
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('expired-access');
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('valid-refresh');
    expect(onAuthExpired).not.toHaveBeenCalled();
  });

  it('does not refresh or expire an existing session for an unauthorized login attempt', async () => {
    setAuthToken('current-access', 'current-refresh', { id: 1 });
    window.addEventListener('scap:auth-expired', onAuthExpired);
    const refreshRequest = vi.spyOn(axios, 'post');

    await api.post('/auth/login', {}, { adapter: unauthorized }).catch(() => undefined);

    expect(refreshRequest).not.toHaveBeenCalled();
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('current-access');
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('current-refresh');
    expect(onAuthExpired).not.toHaveBeenCalled();
  });

  it('clears the session when refresh is rejected as invalid', async () => {
    setAuthToken('expired-access', 'invalid-refresh', { id: 1 });
    window.addEventListener('scap:auth-expired', onAuthExpired);
    vi.spyOn(axios, 'post').mockRejectedValue({ response: { status: 401 } });

    await api.get('/protected', { adapter: unauthorized }).catch(() => undefined);

    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
    expect(onAuthExpired).toHaveBeenCalledOnce();
  });

  it('retries the original request with a refreshed access token', async () => {
    setAuthToken('expired-access', 'valid-refresh', { id: 1 });
    const refreshRequest = vi.spyOn(axios, 'post').mockResolvedValue({
      data: { data: { accessToken: 'fresh-access' } }
    });
    const adapter = vi.fn()
      .mockImplementationOnce(unauthorized)
      .mockImplementationOnce(successful);

    const response = await api.get('/protected', { adapter });

    expect(response.data).toEqual({ ok: true });
    expect(refreshRequest).toHaveBeenCalledOnce();
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('fresh-access');
  });

  it('shares one refresh request between concurrent unauthorized API calls', async () => {
    setAuthToken('expired-access', 'valid-refresh', { id: 1 });
    let resolveRefresh;
    const refreshRequest = vi.spyOn(axios, 'post').mockReturnValue(
      new Promise((resolve) => {
        resolveRefresh = resolve;
      })
    );
    let adapterCalls = 0;
    const adapter = (config) => {
      adapterCalls += 1;
      return adapterCalls <= 2 ? unauthorized(config) : successful(config);
    };

    const requests = [
      api.get('/protected/one', { adapter }),
      api.get('/protected/two', { adapter })
    ];
    await vi.waitFor(() => expect(adapterCalls).toBe(2));
    resolveRefresh({ data: { data: { accessToken: 'fresh-access' } } });

    const responses = await Promise.all(requests);

    expect(responses).toHaveLength(2);
    expect(refreshRequest).toHaveBeenCalledOnce();
  });
});
