import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api.js';

// Everything about slots and bookings.
// Query keys:
//   ['availability', courtId, date]   free/booked/past hours of one court on one day
//   ['bookings', filters]             my bookings list
//   ['booking', id]                   one booking

// GET /api/courts/:id/availability?date= for every court of a venue at once
// (a venue has only a few courts, so one small request each, in parallel).
export function useCourtsAvailability(courtIds, date) {
  return useQueries({
    queries: courtIds.map((id) => ({
      queryKey: ['availability', id, date],
      queryFn: () => api.get(`/courts/${id}/availability?date=${date}`),
      enabled: Boolean(date),
      staleTime: 30 * 1000, // slots change when other people book: refresh often
      refetchInterval: 60 * 1000,
    })),
  });
}

// GET /api/bookings/mine?when=&status=&page=
export function useMyBookings({ when, status, page = 1, limit = 10 }) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (when) params.set('when', when);
  if (status) params.set('status', status);
  return useQuery({
    queryKey: ['bookings', Object.fromEntries(params)],
    queryFn: () => api.get(`/bookings/mine?${params}`),
    placeholderData: keepPreviousData,
  });
}

// GET /api/bookings/:id  (includes canCancel, worked out by the server)
export function useBooking(id) {
  return useQuery({
    queryKey: ['booking', id],
    queryFn: async () => (await api.get(`/bookings/${id}`)).booking,
  });
}

// After anything changes a booking, these caches are out of date.
export function refreshBookingCaches(queryClient) {
  queryClient.invalidateQueries({ queryKey: ['booking'] });
  queryClient.invalidateQueries({ queryKey: ['bookings'] });
  queryClient.invalidateQueries({ queryKey: ['availability'] });
  queryClient.invalidateQueries({ queryKey: ['venues'] }); // home/explore show free slots
  queryClient.invalidateQueries({ queryKey: ['owner'] }); // owner dashboard numbers + lists
  queryClient.invalidateQueries({ queryKey: ['admin'] });
}

// POST /api/bookings { courtId, date, startHour, endHour } -> PENDING booking holding the slots
export function useCreateBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body) => (await api.post('/bookings', body)).booking,
    onSuccess: (booking) => {
      queryClient.setQueryData(['booking', booking.id], { ...booking, canCancel: true });
      refreshBookingCaches(queryClient);
    },
    // 409 = someone else just took a slot: reload availability so it shows as booked
    onError: () => queryClient.invalidateQueries({ queryKey: ['availability'] }),
  });
}

// PATCH /api/bookings/:id/cancel -> { message, booking }
export function useCancelBooking() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => api.patch(`/bookings/${id}/cancel`),
    onSettled: () => refreshBookingCaches(queryClient),
  });
}
