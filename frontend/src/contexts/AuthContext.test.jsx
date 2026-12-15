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

function renderAuthProvider() {
  return render(
    <MemoryRouter>
      <AuthProvider><AuthState /></AuthProvider>
    </MemoryRouter>
  );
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
