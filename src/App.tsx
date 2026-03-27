import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import type { UserRole } from './lib/database.types'
import AppLayout from './components/AppLayout'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import BookingPage from './pages/BookingPage'
import MyBookingsPage from './pages/MyBookingsPage'
import ServicesPage from './pages/ServicesPage'
import SchedulePage from './pages/SchedulePage'
import MasterBookingsPage from './pages/MasterBookingsPage'
import PaymentsPage from './pages/PaymentsPage'
import AdminUsersPage from './pages/AdminUsersPage'
import AdminBookingsPage from './pages/AdminBookingsPage'
import AdminSettingsPage from './pages/AdminSettingsPage'
import NotificationsPage from './pages/NotificationsPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>
  if (!session) return <Navigate to="/auth" replace />
  return <>{children}</>
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth()
  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>
  if (session) return <Navigate to="/" replace />
  return <>{children}</>
}

function RoleGuard({ roles, children }: { roles: UserRole[]; children: React.ReactNode }) {
  const { profile } = useAuth()
  if (!profile || !roles.includes(profile.role)) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <HashRouter>
      <AuthProvider>
        <Routes>
          <Route path="/auth" element={<PublicRoute><AuthPage /></PublicRoute>} />
          <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/booking" element={<RoleGuard roles={['client']}><BookingPage /></RoleGuard>} />
            <Route path="/my-bookings" element={<RoleGuard roles={['client']}><MyBookingsPage /></RoleGuard>} />
            <Route path="/services" element={<RoleGuard roles={['master']}><ServicesPage /></RoleGuard>} />
            <Route path="/schedule" element={<RoleGuard roles={['master']}><SchedulePage /></RoleGuard>} />
            <Route path="/master-bookings" element={<RoleGuard roles={['master']}><MasterBookingsPage /></RoleGuard>} />
            <Route path="/payments" element={<RoleGuard roles={['master']}><PaymentsPage /></RoleGuard>} />
            <Route path="/admin/users" element={<RoleGuard roles={['admin']}><AdminUsersPage /></RoleGuard>} />
            <Route path="/admin/bookings" element={<RoleGuard roles={['admin']}><AdminBookingsPage /></RoleGuard>} />
            <Route path="/admin/settings" element={<RoleGuard roles={['admin']}><AdminSettingsPage /></RoleGuard>} />
            <Route path="/notifications" element={<NotificationsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </HashRouter>
  )
}
