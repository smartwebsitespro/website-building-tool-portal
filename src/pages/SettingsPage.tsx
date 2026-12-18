// SettingsPage.tsx (client portal, src/pages)
// v0.2.0 | 12/17/2026 6:02 PM PST -- Settings is now a page of cards: Branding (logo), Connections and Users. Each card only shows if the signed-in person may use it. The logo upload moved to BrandingPage.tsx.
// v0.1.0 | 12/14/2026 11:00 PM PST -- Settings page for the client. First setting: Logo (upload, preview, remove).
import { Link } from 'react-router-dom'
import { Palette, Plug, Users } from 'lucide-react'
import { useSession } from '../lib/session'
import { canUse } from '../lib/types'
import PageHeader from '../components/PageHeader'
import { Notice } from '../components/ui'

const cardClass = 'rounded-xl border border-slate-200 bg-white p-4 hover:border-indigo-300 hover:bg-indigo-50/40'

export default function SettingsPage() {
  const { project } = useSession()
  if (!project) return null
  const showBranding = canUse(project, 'site-settings')
  const showConnections = project.modules.indexOf('connections') >= 0 && canUse(project, 'connections')
  const showUsers = project.role !== 'employee'
  const none = !showBranding && !showConnections && !showUsers
  return (
    <div>
      <PageHeader title="Settings" description="Set up your portal, your connected accounts and who can sign in." />
      {none && <Notice tone="error">There is nothing here for you to change. Ask the account owner if you need access.</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        {showBranding && (
          <Link to="/settings/branding" className={cardClass}>
            <div className="mb-1 flex items-center gap-2 text-sm font-bold">
              <Palette size={16} className="text-indigo-600" /> Branding
            </div>
            <p className="text-xs text-slate-500">Your logo and how this portal looks.</p>
          </Link>
        )}
        {showConnections && (
          <Link to="/settings/connections" className={cardClass}>
            <div className="mb-1 flex items-center gap-2 text-sm font-bold">
              <Plug size={16} className="text-indigo-600" /> Connections
            </div>
            <p className="text-xs text-slate-500">See which review, social media, payment and Google accounts are linked.</p>
          </Link>
        )}
        {showUsers && (
          <Link to="/settings/users" className={cardClass}>
            <div className="mb-1 flex items-center gap-2 text-sm font-bold">
              <Users size={16} className="text-indigo-600" /> Users
            </div>
            <p className="text-xs text-slate-500">Add the people who work with you and choose what each one can do.</p>
          </Link>
        )}
      </div>
    </div>
  )
}
