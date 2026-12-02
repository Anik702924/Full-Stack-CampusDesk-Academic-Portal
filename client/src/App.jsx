import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext.jsx'
import Layout from './components/Layout.jsx'
import AttendancePage from './pages/AttendancePage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ManagementPage from './pages/ManagementPage.jsx'
import MarksPage from './pages/MarksPage.jsx'
import ResultsPage from './pages/ResultsPage.jsx'

function LoadingScreen() {
  return <div className="grid min-h-screen place-items-center text-sm font-semibold text-slate-500">Loading CampusDesk…</div>
}

function RequireAuth({ children, roles }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  return children
}

function ProtectedPage({ children, roles }) {
  return (
    <RequireAuth roles={roles}>
      <Layout>{children}</Layout>
    </RequireAuth>
  )
}

const admin = ['admin']
const adminFaculty = ['admin', 'faculty']
const allRoles = ['admin', 'faculty', 'student']

export default function App() {
  const { user, loading } = useAuth()
  if (loading) return <LoadingScreen />

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route path="/" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
      <Route path="/dashboard" element={<ProtectedPage><DashboardPage /></ProtectedPage>} />
      <Route path="/students" element={<ProtectedPage roles={adminFaculty}><ManagementPage resource="students" /></ProtectedPage>} />
      <Route path="/faculty" element={<ProtectedPage roles={admin}><ManagementPage resource="faculty" /></ProtectedPage>} />
      <Route path="/departments" element={<ProtectedPage roles={admin}><ManagementPage resource="departments" /></ProtectedPage>} />
      <Route path="/courses" element={<ProtectedPage roles={admin}><ManagementPage resource="courses" /></ProtectedPage>} />
      <Route path="/subjects" element={<ProtectedPage><ManagementPage resource="subjects" /></ProtectedPage>} />
      <Route path="/users" element={<ProtectedPage roles={admin}><ManagementPage resource="users" /></ProtectedPage>} />
      <Route path="/attendance" element={<ProtectedPage roles={allRoles}><AttendancePage /></ProtectedPage>} />
      <Route path="/marks" element={<ProtectedPage roles={allRoles}><MarksPage /></ProtectedPage>} />
      <Route path="/results" element={<ProtectedPage roles={allRoles}><ResultsPage /></ProtectedPage>} />
      <Route path="*" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
    </Routes>
  )
}
