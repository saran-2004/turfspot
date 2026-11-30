import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { router } from './router.jsx';
// Self-hosted font: Inter for everything
import '@fontsource-variable/inter';
import './index.css';

// TanStack Query: caches API data and handles loading/error states.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000, // data counts as fresh for 30s, then refetches in the background
      retry: (failureCount, error) => {
        // Don't retry "you're not allowed / doesn't exist" answers, only network or server errors
        if (error?.status >= 400 && error?.status < 500) return false;
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
    },
  },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>
);
