import { createBrowserRouter } from 'react-router';
import Layout from './components/Layout.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import HomePage from './pages/HomePage.jsx';
import ExplorePage from './pages/ExplorePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import VenuePage from './pages/VenuePage.jsx';
import MyBookingsPage from './pages/MyBookingsPage.jsx';
import BookingPage from './pages/BookingPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import CreditsPage from './pages/CreditsPage.jsx';
import OwnerDashboardPage from './pages/owner/OwnerDashboardPage.jsx';
import OwnerBookingsPage from './pages/owner/OwnerBookingsPage.jsx';
import VenueEditorPage from './pages/owner/VenueEditorPage.jsx';
import AdminPage from './pages/admin/AdminPage.jsx';

// All pages share the Layout (navbar + footer).
// Pages inside RequireAuth need a logged-in user with one of the given roles.
export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/explore', element: <ExplorePage /> },
      { path: '/venues/:id', element: <VenuePage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/credits', element: <CreditsPage /> },
      {
        element: <RequireAuth roles={['PLAYER']} />,
        children: [
          { path: '/bookings', element: <MyBookingsPage /> },
          { path: '/bookings/:id', element: <BookingPage /> }, // checkout + details + cancel
        ],
      },
      {
        element: <RequireAuth roles={['OWNER']} />,
        children: [
          { path: '/owner', element: <OwnerDashboardPage /> },
          { path: '/owner/bookings', element: <OwnerBookingsPage /> },
          { path: '/owner/venues/new', element: <VenueEditorPage /> },
          { path: '/owner/venues/:id', element: <VenueEditorPage /> },
        ],
      },
      {
        element: <RequireAuth roles={['ADMIN']} />,
        children: [{ path: '/admin', element: <AdminPage /> }],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
