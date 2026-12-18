// App.tsx (client portal, src)
// v0.12.0 | 12/18/2026 1:13 AM PST -- the client's brand (main color, browser icon) is applied: from the public brand before sign-in, and from the project once signed in.
// v0.11.1 | 12/17/2026 11:22 PM PST -- the /leads route only exists while Forms and Leads is switched on (LEADS_ON in labels.ts).
// v0.11.0 | 12/17/2026 10:32 PM PST -- new /leads route (Forms and Leads).
// v0.10.0 | 12/17/2026 6:02 PM PST -- new Email Manager pages (/email, /email/newsletter, /email/woocommerce-templates); Settings becomes cards with /settings/branding, /settings/connections and /settings/users; the old /newsletter, /connections and /users addresses redirect to the new ones.
// v0.9.0 | 12/17/2026 2:35 AM PST -- new /connections route.
// v0.8.0 | 12/17/2026 12:59 AM PST -- new /users route (account owners manage the people on the account).
// v0.7.0 | 12/17/2026 12:30 AM PST -- new /reviews route.
// v0.6.0 | 12/16/2026 11:41 PM PST -- new /documents route.
// v0.5.0 | 12/16/2026 9:49 PM PST -- new /reports route.
// v0.4.0 | 12/16/2026 9:16 PM PST -- new /store route.
// v0.3.0 | 12/14/2026 11:00 PM PST -- new /settings route.
// v0.2.0 | 12/14/2026 9:45 PM PST -- the home route now shows DashboardPage (HomePage.tsx can be deleted).
import { Navigate, Route, Routes } from 'react-router-dom'
import { useEffect } from 'react'
import { applyBrand, bootBrand } from './lib/brand'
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
import LeadsPage from './pages/LeadsPage'
import { LEADS_ON } from './lib/labels'
import UsersPage from './pages/UsersPage'
import ConnectionsPage from './pages/ConnectionsPage'
import EmailManagerPage from './pages/EmailManagerPage'
import EmailTemplatesPage from './pages/EmailTemplatesPage'
import BrandingPage from './pages/BrandingPage'

export default function App() {
  const { token, project, ready } = useSession()
  useEffect(() => {
    void bootBrand()
  }, [])
  useEffect(() => {
    if (project) applyBrand(project.brand)
  }, [project])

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
        <Route path="/email" element={<EmailManagerPage />} />
        <Route path="/email/newsletter" element={<NewsletterPage />} />
        <Route path="/email/woocommerce-templates" element={<EmailTemplatesPage />} />
        <Route path="/newsletter" element={<Navigate to="/email/newsletter" replace />} />
        <Route path="/store" element={<StorePage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        {LEADS_ON && <Route path="/leads" element={<LeadsPage />} />}
        <Route path="/users" element={<Navigate to="/settings/users" replace />} />
        <Route path="/connections" element={<Navigate to="/settings/connections" replace />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/settings/branding" element={<BrandingPage />} />
        <Route path="/settings/connections" element={<ConnectionsPage />} />
        <Route path="/settings/users" element={<UsersPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
