import { createBrowserRouter } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import AuthLayout from './layouts/AuthLayout'
import ProtectedRoute from '../features/auth/components/ProtectedRoute'
import RoleRoute from '../features/auth/components/RoleRoute'
import { PageLoader } from '../shared/components/Loader'
import { Navigate } from 'react-router-dom'

// Every page is loaded on demand (code splitting), so the first visit downloads only what it needs.
const page = (importer) => ({
  lazy: async () => ({ Component: (await importer()).default }),
})

export const router = createBrowserRouter([
  {
    HydrateFallback: () => <PageLoader className="min-h-screen" />,
    children: [
      {
        element: <MainLayout />,
        children: [
          { index: true, ...page(() => import('../features/home/pages/HomePage')) },
          { path: 'about', ...page(() => import('../features/about/pages/AboutPage')) },
          { path: 'services', ...page(() => import('../features/services/pages/ServicePage')) },
          { path: 'music', ...page(() => import('../features/music/pages/MusicPage')) },
          { path: 'music/albums/:id', ...page(() => import('../features/music/pages/AlbumPage')) },
          { path: 'videos', ...page(() => import('../features/videos/pages/VideosPage')) },
          { path: 'gallery', ...page(() => import('../features/gallery/pages/GalleryPage')) },
          { path: 'contact', ...page(() => import('../features/contact/pages/ContactPage')) },

          { path: 'book', ...page(() => import('../features/booking/pages/BookingPage')) },
          { path: 'book/payment', ...page(() => import('../features/payment/pages/PaymentPage')) },
          { path: 'booking/success', ...page(() => import('../features/booking/pages/BookingSuccessPage')) },
          // Set the backend's Paystack callback URL to https://YOUR-SITE/payment/success
          { path: 'payment/callback', ...page(() => import('../features/payment/pages/PaymentSuccessPage')) },
          { path: 'payment/success', ...page(() => import('../features/payment/pages/PaymentSuccessPage')) },
          { path: 'payment/failed', ...page(() => import('../features/payment/pages/PaymentFailedPage')) },

          {
            element: <ProtectedRoute />,
            children: [{ path: 'profile', element: <Navigate to="/dashboard/profile" replace /> }],
          },

          { path: '*', ...page(() => import('../features/home/pages/NotFoundPage')) },
        ],
      },
      {
        element: <AuthLayout />,
        children: [
          { path: 'login', ...page(() => import('../features/auth/pages/LoginPage')) },
          { path: 'register', ...page(() => import('../features/auth/pages/RegisterPage')) },
          { path: 'confirm-email', ...page(() => import('../features/auth/pages/ConfirmEmailPage')) },
          { path: 'forgot-password', ...page(() => import('../features/auth/pages/ForgotPasswordPage')) },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          // Customers only: employees who open /dashboard are sent to /admin
          {
            element: <RoleRoute allow="customer" />,
            children: [
              {
                path: 'dashboard',
                ...page(() => import('../features/dashboard/layout/DashboardLayout')),
                children: [
                  { index: true, ...page(() => import('../features/dashboard/pages/DashboardHome')) },
                  { path: 'bookings', ...page(() => import('../features/dashboard/pages/BookingsPage')) },
                  { path: 'status', ...page(() => import('../features/dashboard/pages/BookingStatusPage')) },
                  { path: 'profile', ...page(() => import('../features/dashboard/pages/ProfilePage')) },
                  { path: 'rewards', ...page(() => import('../features/dashboard/pages/RewardsPage')) },
                ],
              },
            ],
          },
          // Employees only: customers who open /admin are sent to /dashboard
          {
            element: <RoleRoute allow="staff" />,
            children: [
              {
                path: 'admin',
                ...page(() => import('../features/admin/layout/AdminLayout')),
                children: [
                  { index: true, ...page(() => import('../features/admin/pages/AdminOverviewPage')) },
                  { path: 'bookings', ...page(() => import('../features/admin/pages/AdminBookingsPage')) },
                  { path: 'orders', ...page(() => import('../features/admin/pages/AdminOrdersPage')) },
                  { path: 'orders/:id', ...page(() => import('../features/admin/pages/AdminOrderDetailPage')) },
                  { path: 'payments', ...page(() => import('../features/admin/pages/AdminPaymentsPage')) },
                  { path: 'media', ...page(() => import('../features/admin/pages/AdminMediaPage')) },
                  { path: 'messages', ...page(() => import('../features/admin/pages/AdminMessagesPage')) },
                  { path: 'team', ...page(() => import('../features/admin/pages/AdminTeamPage')) },
                  { path: 'profile', ...page(() => import('../features/admin/pages/AdminProfilePage')) },
                  { path: '*', element: <Navigate to="/admin" replace /> },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
])