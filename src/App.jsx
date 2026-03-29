import { Suspense, lazy } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import AppLayout from './components/layout/AppLayout'
import ProtectedRoute from './components/common/ProtectedRoute'
import Loader from './components/common/Loader'
import AppErrorBoundary from './components/common/AppErrorBoundary'
import { useAuth } from './hooks/useAuth'

const LandingPage = lazy(() => import('./pages/Landing'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const CatalogPage = lazy(() => import('./pages/CatalogPage'))
const CartPage = lazy(() => import('./pages/CartPage'))
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'))
const WalletPage = lazy(() => import('./pages/WalletPage'))
const OrdersPage = lazy(() => import('./pages/OrdersPage'))
const StaffVerificationPage = lazy(() => import('./pages/StaffVerificationPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))

function RouteLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader label="Loading FlashCart workspace" />
    </div>
  )
}

export default function App() {
  const { user, role } = useAuth()

  return (
    <AppErrorBoundary>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
          <Route path="/" element={user ? <Navigate to="/app" replace /> : <LandingPage />} />
          <Route path="/auth" element={user ? <Navigate to="/app" replace /> : <AuthPage />} />
          <Route path="/admin-login" element={user && role === 'admin' ? <Navigate to="/app/admin" replace /> : <AdminLoginPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route path="catalog" element={<CatalogPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route path="checkout" element={<CheckoutPage />} />
            <Route path="wallet" element={<WalletPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route
              path="verify"
              element={
                <ProtectedRoute allowedRoles={['staff', 'admin']}>
                  <StaffVerificationPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminPage />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to={user ? '/app' : '/'} replace />} />
        </Routes>
      </Suspense>

      <Toaster richColors position="top-right" toastOptions={{ className: 'border border-white/10 shadow-xl' }} />
    </AppErrorBoundary>
  )
}
