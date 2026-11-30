import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query';
import { api } from '../lib/api.js';

export const VENUES_PER_PAGE = 6;

// GET /api/venues?city=&sport=&q=&page=&limit=&date=&hour=
// - date: the API also returns each venue's free hours that day (availableSlots)
// - hour: only venues with a court free at that hour
// The filters are part of the query key, so each search is cached separately.
export function useVenues({ city, sport, q, page = 1, date, hour, limit = VENUES_PER_PAGE }) {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (city) params.set('city', city);
  if (sport) params.set('sport', sport);
  if (q) params.set('q', q);
  if (date) params.set('date', date);
  if (date && hour !== undefined && hour !== null && hour !== '') params.set('hour', String(hour));

  return useQuery({
    queryKey: ['venues', Object.fromEntries(params)],
    queryFn: () => api.get(`/venues?${params}`),
    // While the next page/search loads, keep showing the old results (faded)
    placeholderData: keepPreviousData,
  });
}

// How many venues offer each sport (for the sport cards). One small request
// per sport (limit=1, we only read the total), cached for 10 minutes.
export function useSportCounts(sports) {
  const results = useQueries({
    queries: sports.map((s) => ({
      queryKey: ['venues', { sport: s, limit: '1', page: '1' }],
      queryFn: () => api.get(`/venues?sport=${s.toLowerCase()}&limit=1`),
      staleTime: 10 * 60 * 1000,
    })),
  });
  return Object.fromEntries(sports.map((s, i) => [s, results[i].data?.pagination.total]));
}

// GET /api/venues/cities -> ["Bengaluru", "Chennai", ...]
export function useCities() {
  return useQuery({
    queryKey: ['cities'],
    queryFn: async () => (await api.get('/venues/cities')).cities,
    staleTime: 10 * 60 * 1000,
  });
}

// GET /api/venues/:id  (no id = nothing to load, e.g. the "new venue" form)
export function useVenue(id) {
  return useQuery({
    queryKey: ['venue', id],
    queryFn: async () => (await api.get(`/venues/${id}`)).venue,
    enabled: Boolean(id),
  });
}
