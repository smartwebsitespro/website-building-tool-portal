// App.tsx (client portal, src)
// v0.9.0 | 12/17/2026 2:35 AM PST -- new /connections route.
// v0.8.0 | 12/17/2026 12:59 AM PST -- new /users route (account owners manage the people on the account).
// v0.7.0 | 12/17/2026 12:30 AM PST -- new /reviews route.
// v0.6.0 | 12/16/2026 11:41 PM PST -- new /documents route.
// v0.5.0 | 12/16/2026 9:49 PM PST -- new /reports route.
// v0.4.0 | 12/16/2026 9:16 PM PST -- new /store route.
// v0.3.0 | 12/14/2026 11:00 PM PST -- new /settings route.
// v0.2.0 | 12/14/2026 9:45 PM PST -- the home route now shows DashboardPage (HomePage.tsx can be deleted).
import { Navigate, Route, Routes } from 'react-router-dom'
import { useSession } from './lib/session'
import { Spinner } from './components/ui'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import NewsletterPage from './pages/NewsletterPage'
import SettingsPage from './pages/SettingsPage'
import StorePage from './pages/StorePage'
import ReportsPage from './pages/ReportsPage'
import DocumentsPage from './pages/DocumentsPage'
import ReviewsPage from './pages/ReviewsPage'
import UsersPage from './pages/UsersPage'
import ConnectionsPage from './pages/ConnectionsPage'

export default function App() {
  const { token, project, ready } = useSession()

  if (!ready) return <Spinner label="Loading" />

  if (!token || !project) {
    return (
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/newsletter" element={<NewsletterPage />} />
        <Route path="/store" element={<StorePage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/connections" element={<ConnectionsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
