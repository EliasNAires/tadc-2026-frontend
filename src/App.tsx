import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/auth/AuthProvider'
import { RequireAuth } from '@/auth/RequireAuth'
import { NotificationProvider } from '@/context/NotificationContext'
import { AppLayout } from '@/components/layout/AppLayout'
import { ActivityDetailPage } from '@/pages/ActivityDetailPage'
import { CreateActivityPage } from '@/pages/CreateActivityPage'
import { EditActivityPage } from '@/pages/EditActivityPage'
import { ExplorePage } from '@/pages/ExplorePage'
import { JoinActivityPage } from '@/pages/JoinActivityPage'
import { LoginPage } from '@/pages/LoginPage'
import { MyActivitiesPage } from '@/pages/MyActivitiesPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { AdminLayout } from '@/components/admin/AdminLayout'
import { AdminStatsPage } from '@/pages/AdminStatsPage'
import { AdminUsersPage } from '@/pages/AdminUsersPage'
import { VotingPage } from '@/pages/VotingPage'

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route element={<AppLayout />}>
              {/* Pública: landing de invitación (F-007, FED-006) */}
              <Route path="/activities/:externalId/join" element={<JoinActivityPage />} />

              {/* El resto exige sesión: la API sólo deja públicos auth y el preview de join */}
              <Route element={<RequireAuth />}>
                <Route path="/" element={<ExplorePage />} />
                <Route path="/activities/new" element={<CreateActivityPage />} />
                <Route path="/activities/:externalId" element={<ActivityDetailPage />} />
                <Route path="/activities/:externalId/edit" element={<EditActivityPage />} />
                <Route path="/votings/:externalId" element={<VotingPage />} />
                <Route path="/me/activities" element={<MyActivitiesPage />} />
                <Route path="/me/notifications" element={<NotificationsPage />} />
                {/* F-029: preferencia de proveedor de clima del usuario */}
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminStatsPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                </Route>
                <Route path="/home" element={<Navigate to="/me/activities" replace />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  )
}
