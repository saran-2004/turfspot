import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

// Who is logged in? The login cookie is httpOnly, so JavaScript can't read it.
// Instead we ask the server: GET /api/auth/me. TanStack Query caches the answer
// under the key ['me'], so every component that calls useCurrentUser() shares it.
const ME_KEY = ['me'];

// Where each role starts after logging in (when no page asked for login)
export const homeFor = (user) => ({ OWNER: '/owner', ADMIN: '/admin' })[user?.role] ?? '/';

export function useCurrentUser() {
  const query = useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        const data = await api.get('/auth/me');
        return data.user;
      } catch (err) {
        if (err.status === 401) return null; // not logged in: a normal answer, not an error
        throw err;
      }
    },
    staleTime: 5 * 60 * 1000, // re-check at most every 5 minutes
    retry: false,
  });

  return {
    user: query.data ?? null,
    isLoading: query.isPending,
  };
}

// Login and register both answer { user } and set the cookie.
// We put that user straight into the ['me'] cache, so the navbar updates instantly.
export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (credentials) => api.post('/auth/login', credentials),
    onSuccess: (data) => queryClient.setQueryData(ME_KEY, data.user),
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (details) => api.post('/auth/register', details),
    onSuccess: (data) => queryClient.setQueryData(ME_KEY, data.user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => {
      // Forget everything that belonged to this user (bookings etc.), then mark logged out
      queryClient.clear();
      queryClient.setQueryData(ME_KEY, null);
    },
  });
}
