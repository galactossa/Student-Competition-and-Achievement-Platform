import { StrictMode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY } from '../api/axios';
import { authApi } from '../api/authApi';
import { AuthProvider } from './AuthContext';
import useAuth from '../hooks/useAuth';

vi.mock('../api/authApi', () => ({
  authApi: {
    me: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn()
  }
}));

function AuthState() {
  const { user, loading } = useAuth();
  if (loading) return <p>Memeriksa sesi</p>;
  return <p>{user ? `User: ${user.name}` : 'Tidak login'}</p>;
}

function LoginAsNewUser() {
  const { login } = useAuth();
  return <button onClick={() => { void login('baru@scap.test', 'Password123!'); }}>Masuk akun baru</button>;
}

function renderAuthProvider(children = <AuthState />) {
  return render(
    <StrictMode>
      <MemoryRouter>
      <AuthProvider>{children}</AuthProvider>
      </MemoryRouter>
    </StrictMode>
  );
}

function deferred() {
  let resolve;
  const promise = new Promise((complete) => { resolve = complete; });
  return { promise, resolve };
}

describe('AuthProvider session restoration', () => {
  beforeEach(() => {
    localStorage.setItem(ACCESS_TOKEN_KEY, 'stored-access-token');
    localStorage.setItem(REFRESH_TOKEN_KEY, 'stored-refresh-token');
    localStorage.setItem(USER_KEY, JSON.stringify({
      id: 12,
      name: 'Mahasiswa Aktif',
      role: 'mahasiswa'
    }));
    vi.mocked(authApi.me).mockReset();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('keeps the stored session when profile verification fails due to a server/network error', async () => {
    vi.mocked(authApi.me).mockRejectedValue({ response: { status: 503 } });

    renderAuthProvider();

    expect(await screen.findByText('User: Mahasiswa Aktif')).toBeInTheDocument();
    await waitFor(() => expect(authApi.me).toHaveBeenCalledOnce());
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('stored-access-token');
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('stored-refresh-token');
  });

  it('lets a cached user continue while session verification is still pending', async () => {
    let rejectVerification;
    vi.mocked(authApi.me).mockImplementation(() => new Promise((_resolve, reject) => {
      rejectVerification = reject;
    }));

    renderAuthProvider();

    expect(screen.getByText('User: Mahasiswa Aktif')).toBeInTheDocument();
    expect(authApi.me).toHaveBeenCalledOnce();
    rejectVerification({ response: { status: 503 } });
    await waitFor(() => expect(authApi.me).toHaveBeenCalledOnce());
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('stored-access-token');
  });

  it('does not let an old profile request overwrite the account that just logged in', async () => {
    const oldRequest = deferred();
    const newRequest = deferred();
    const newUser = { id: 21, name: 'Pengguna Baru', role: 'competition_organizer' };
    vi.mocked(authApi.me)
      .mockReturnValueOnce(oldRequest.promise)
      .mockReturnValueOnce(newRequest.promise);
    vi.mocked(authApi.login).mockResolvedValue({
      data: { data: { user: newUser, accessToken: 'new-access-token', refreshToken: 'new-refresh-token' } }
    });

    renderAuthProvider(<><AuthState /><LoginAsNewUser /></>);

    fireEvent.click(screen.getByRole('button', { name: 'Masuk akun baru' }));
    await waitFor(() => expect(authApi.me).toHaveBeenCalledTimes(2));
    newRequest.resolve({ data: { data: { user: newUser, student: null } } });
    expect(await screen.findByText('User: Pengguna Baru')).toBeInTheDocument();
    oldRequest.resolve({
      data: { data: { user: { id: 12, name: 'Mahasiswa Aktif', role: 'mahasiswa' }, student: null } }
    });

    await waitFor(() => {
      expect(screen.getByText('User: Pengguna Baru')).toBeInTheDocument();
      expect(JSON.parse(localStorage.getItem(USER_KEY))).toEqual(newUser);
    });
  });

  it('does not redirect when verification is unavailable and there is no cached user', async () => {
    localStorage.removeItem(USER_KEY);
    vi.mocked(authApi.me)
      .mockRejectedValueOnce({ response: { status: 503 } })
      .mockResolvedValueOnce({
        data: {
          data: {
            user: { id: 12, name: 'Mahasiswa Aktif', role: 'mahasiswa' },
            student: null
          }
        }
      });

    renderAuthProvider();

    expect(await screen.findByText('Memeriksa sesi')).toBeInTheDocument();
    expect(screen.queryByText('Tidak login')).not.toBeInTheDocument();
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('stored-access-token');

    fireEvent(window, new Event('online'));

    expect(await screen.findByText('User: Mahasiswa Aktif')).toBeInTheDocument();
  });

  it('keeps the stored session when refresh is temporarily unavailable after an unauthorized profile response', async () => {
    vi.mocked(authApi.me).mockRejectedValue({
      response: { status: 401 },
      config: { _refreshUnavailable: true }
    });

    renderAuthProvider();

    expect(await screen.findByText('User: Mahasiswa Aktif')).toBeInTheDocument();
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBe('stored-access-token');
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('stored-refresh-token');
  });

  it('clears the stored session when the server confirms the session is invalid', async () => {
    vi.mocked(authApi.me).mockRejectedValue({ response: { status: 401 } });

    renderAuthProvider();

    expect(await screen.findByText('Tidak login')).toBeInTheDocument();
    expect(localStorage.getItem(ACCESS_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(USER_KEY)).toBeNull();
  });
});
