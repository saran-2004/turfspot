import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

// Data for the owner dashboard and the admin panel.
// Query keys start with 'owner' or 'admin', so one invalidate refreshes a whole area.

// { a: 1, b: undefined, c: '' } -> "a=1" (empty filters are left out)
const toParams = (filters) =>
  new URLSearchParams(Object.entries(filters).filter(([, v]) => v !== undefined && v !== null && v !== ''));

// ---------- owner ----------

// GET /api/owner/stats -> { stats, earningsByDay, today, venues }
export function useOwnerStats() {
  return useQuery({ queryKey: ['owner', 'stats'], queryFn: () => api.get('/owner/stats') });
}

// GET /api/owner/bookings?venueId=&date=&status=&when=&page=
export function useOwnerBookings(filters) {
  const params = toParams(filters);
  return useQuery({
    queryKey: ['owner', 'bookings', Object.fromEntries(params)],
    queryFn: () => api.get(`/owner/bookings?${params}`),
    placeholderData: keepPreviousData,
  });
}

// After a venue or court changes: the editor, the dashboard and public search are stale
function refreshVenueCaches(queryClient, venueId) {
  if (venueId) queryClient.invalidateQueries({ queryKey: ['venue', venueId] });
  queryClient.invalidateQueries({ queryKey: ['owner'] });
  queryClient.invalidateQueries({ queryKey: ['admin'] });
  queryClient.invalidateQueries({ queryKey: ['venues'] });
  queryClient.invalidateQueries({ queryKey: ['cities'] });
}

// One hook for every venue/court change, e.g.
//   save.mutate({ method: 'patch', path: `/courts/${id}`, body: { isActive: false } })
// `venueId` tells it which venue page to refresh afterwards.
export function useVenueMutation(venueId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ method, path, body }) => api[method](path, body),
    onSuccess: (data) => refreshVenueCaches(queryClient, venueId ?? data?.venue?.id),
  });
}

// ---------- admin ----------

export function useAdminStats() {
  return useQuery({ queryKey: ['admin', 'stats'], queryFn: () => api.get('/admin/stats') });
}

// kind: 'venues' | 'bookings' | 'users'  ->  GET /api/admin/<kind>?filters
export function useAdminList(kind, filters) {
  const params = toParams(filters);
  return useQuery({
    queryKey: ['admin', kind, Object.fromEntries(params)],
    queryFn: () => api.get(`/admin/${kind}?${params}`),
    placeholderData: keepPreviousData,
  });
}

// PATCH /api/admin/venues/:id/approval { isApproved }
export function useSetApproval() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isApproved }) => api.patch(`/admin/venues/${id}/approval`, { isApproved }),
    onSuccess: (data) => refreshVenueCaches(queryClient, data.venue.id),
  });
}
