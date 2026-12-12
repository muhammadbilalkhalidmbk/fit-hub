import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { PublicLayout } from './components/layout/PublicLayout';
import { GuestOnly, RequireRole, RootLayout } from './components/layout/RouteGuards';
import { PageLoader } from './components/ui/Feedback';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';

// Pages are code-split so visitors only download what they open.
const page = (load) => {
  const Component = lazy(load);
  return (
    <Suspense fallback={<PageLoader />}>
      <Component />
    </Suspense>
  );
};

const ProfilePage = () => import('./pages/ProfilePage');

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'gyms', element: page(() => import('./pages/gyms/GymsPage')) },
          { path: 'gyms/:id', element: page(() => import('./pages/gyms/GymDetailPage')) },
          { path: 'trainers', element: page(() => import('./pages/trainers/TrainersPage')) },
          { path: 'trainers/:id', element: page(() => import('./pages/trainers/TrainerDetailPage')) },
          { path: 'shop', element: page(() => import('./pages/shop/ShopPage')) },
          { path: 'shop/:id', element: page(() => import('./pages/shop/ProductDetailPage')) },
          { path: 'cart', element: page(() => import('./pages/shop/CartPage')) },
          { path: 'membership', element: page(() => import('./pages/membership/PlansPage')) },
          { path: 'coach', element: page(() => import('./pages/coach/CoachLandingPage')) },
          {
            element: <RequireRole roles={['customer']} />,
            children: [
              { path: 'checkout', element: page(() => import('./pages/shop/CheckoutPage')) },
              { path: 'membership/:planId', element: page(() => import('./pages/membership/SubscribePage')) },
            ],
          },
          {
            element: <GuestOnly />,
            children: [
              { path: 'login', element: page(() => import('./pages/auth/LoginPage')) },
              { path: 'register', element: page(() => import('./pages/auth/RegisterPage')) },
              { path: 'register/:role', element: page(() => import('./pages/auth/RegisterFormPage')) },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },

      // Role dashboards
      {
        element: <RequireRole roles={['customer']} />,
        children: [
          {
            path: 'account',
            element: <DashboardLayout />,
            children: [
              { index: true, element: page(() => import('./pages/account/AccountOverviewPage')) },
              { path: 'bookings', element: page(() => import('./pages/account/AccountBookingsPage')) },
              { path: 'orders', element: page(() => import('./pages/account/AccountOrdersPage')) },
              { path: 'membership', element: page(() => import('./pages/account/AccountMembershipPage')) },
              { path: 'coach', element: page(() => import('./pages/coach/CoachOverviewPage')) },
              { path: 'coach/chat', element: page(() => import('./pages/coach/CoachChatPage')) },
              { path: 'coach/profile', element: page(() => import('./pages/coach/FitnessProfilePage')) },
              { path: 'coach/diet', element: page(() => import('./pages/coach/DietPlanPage')) },
              { path: 'coach/workouts', element: page(() => import('./pages/coach/WorkoutPlanPage')) },
              { path: 'coach/nutrition', element: page(() => import('./pages/coach/NutritionPage')) },
              { path: 'coach/progress', element: page(() => import('./pages/coach/ProgressPage')) },
              { path: 'coach/checkins', element: page(() => import('./pages/coach/CheckinsPage')) },
              { path: 'coach/reports', element: page(() => import('./pages/coach/ReportsPage')) },
              { path: 'profile', element: page(ProfilePage) },
            ],
          },
        ],
      },
      {
        element: <RequireRole roles={['trainer']} />,
        children: [
          {
            path: 'trainer',
            element: <DashboardLayout />,
            children: [
              { index: true, element: page(() => import('./pages/trainer/TrainerOverviewPage')) },
              { path: 'bookings', element: page(() => import('./pages/trainer/TrainerBookingsPage')) },
              { path: 'profile', element: page(ProfilePage) },
            ],
          },
        ],
      },
      {
        element: <RequireRole roles={['seller']} />,
        children: [
          {
            path: 'seller',
            element: <DashboardLayout />,
            children: [
              { index: true, element: page(() => import('./pages/seller/SellerOverviewPage')) },
              { path: 'products', element: page(() => import('./pages/seller/SellerProductsPage')) },
              { path: 'orders', element: page(() => import('./pages/seller/SellerOrdersPage')) },
              { path: 'profile', element: page(ProfilePage) },
            ],
          },
        ],
      },
      {
        element: <RequireRole roles={['admin']} />,
        children: [
          {
            path: 'admin',
            element: <DashboardLayout />,
            children: [
              { index: true, element: page(() => import('./pages/admin/AdminOverviewPage')) },
              { path: 'memberships', element: page(() => import('./pages/admin/AdminMembershipsPage')) },
              { path: 'trainers', element: page(() => import('./pages/admin/AdminTrainersPage')) },
              { path: 'sellers', element: page(() => import('./pages/admin/AdminSellersPage')) },
              { path: 'customers', element: page(() => import('./pages/admin/AdminCustomersPage')) },
              { path: 'orders', element: page(() => import('./pages/admin/AdminOrdersPage')) },
              { path: 'products', element: page(() => import('./pages/admin/AdminProductsPage')) },
              { path: 'gyms', element: page(() => import('./pages/admin/AdminGymsPage')) },
              { path: 'plans', element: page(() => import('./pages/admin/AdminPlansPage')) },
              { path: 'coupons', element: page(() => import('./pages/admin/AdminCouponsPage')) },
              { path: 'ai', element: page(() => import('./pages/admin/AdminAIPage')) },
              { path: 'profile', element: page(ProfilePage) },
            ],
          },
        ],
      },
    ],
  },
]);
