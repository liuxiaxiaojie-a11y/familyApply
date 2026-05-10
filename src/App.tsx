import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { CalendarProvider } from './contexts/CalendarContext'
import { AuthPage }     from './pages/AuthPage'
import { SetupPage }    from './pages/SetupPage'
import { InvitePage }   from './pages/InvitePage'
import { CalendarPage } from './pages/CalendarPage'
import { AgendaPage }   from './pages/AgendaPage'
import { MembersPage }  from './pages/MembersPage'
import { SettingsPage } from './pages/SettingsPage'
import { BottomNav }    from './components/layout/BottomNav'

const queryClient = new QueryClient()

function AppRoutes() {
  const { user, family, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-500 rounded-full animate-spin" />
      </div>
    )
  }

  // Not logged in
  if (!user) {
    return (
      <Routes>
        <Route path="/invite/:token" element={<InvitePage />} />
        <Route path="*" element={<AuthPage />} />
      </Routes>
    )
  }

  // Logged in but no family
  if (!family) {
    return (
      <Routes>
        <Route path="/invite/:token" element={<InvitePage />} />
        <Route path="*" element={<SetupPage />} />
      </Routes>
    )
  }

  // Full app
  return (
    <CalendarProvider>
      <div className="flex flex-col min-h-screen">
        <Routes>
          <Route path="/"         element={<CalendarPage />} />
          <Route path="/agenda"   element={<AgendaPage />} />
          <Route path="/members"  element={<MembersPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/invite/:token" element={<InvitePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <BottomNav />
      </div>
    </CalendarProvider>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
