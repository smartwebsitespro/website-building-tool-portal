// Layout.tsx (client portal, src/components)
// v0.15.1 | 12/17/2026 11:22 PM PST -- the Forms and Leads link is hidden while that tool is paused (LEADS_ON in labels.ts).
// v0.15.0 | 12/17/2026 10:32 PM PST -- new 'Forms and Leads' menu link (Leads page).
// v0.14.0 | 12/17/2026 8:45 PM PST -- sidebar links turn indigo when the mouse is over them (links, Settings, Sign out); 'Live Website' link (opens your site in a new tab) under Settings when a shop address is known (needs worker v0.13.1).
// v0.13.0 | 12/17/2026 6:02 PM PST -- menu names: Email Manager (was Newsletter), Shop Manager (was Store), Review Manager (was Reviews). Connections and Users links are gone from the sidebar (they are cards on Settings now). Settings sits at the bottom of the sidebar, just above Sign out, shown when the person can use Branding, Connections or Users.
// v0.12.0 | 12/17/2026 2:35 AM PST -- Connections link (plug icon), shown with the Connections tool.
// v0.11.0 | 12/17/2026 12:59 AM PST -- sidebar links follow the signed-in person's ticks (an employee only sees the tools ticked for them); Users link (owners only); Reports has its own tick.
// v0.10.0 | 12/17/2026 12:30 AM PST -- Reviews link (star icon) in the sidebar, shown with the Reviews tool.
// v0.9.1 | 12/17/2026 12:05 AM PST -- the browser tab title goes back to 'Website Admin Portal' after sign-out, and 'Website Admin Portal' replaces 'Your site portal' as the fallback.
// v0.9.0 | 12/16/2026 11:50 PM PST -- the site title is 'The <business name> Website Admin Portal' (sidebar text when there is no logo, and the browser tab title).
// v0.8.0 | 12/16/2026 11:41 PM PST -- Documents link (folder icon) in the sidebar, shown with the Document library tool.
// v0.7.0 | 12/16/2026 9:49 PM PST -- Reports link (chart icon) in the sidebar under Store, shown with the Store tool.
// v0.6.0 | 12/16/2026 9:30 PM PST -- the sidebar logo box is a fixed 7rem tall (h-28) and the main area starts with a full-width 'page-header-slot' where each page's gradient header band is drawn, same height as the logo box. Page content sits below it with the old padding and width.
// v0.5.0 | 12/16/2026 9:16 PM PST -- Store link in the sidebar (under Newsletter) when the Store tool is switched on.
// v0.4.2 | 12/15/2026 9:05 PM PST -- 'Portal Live' pill (light green fill, dark green border and text) under the logo in the sidebar header and the phone top bar.
// v0.4.1 | 12/14/2026 11:30 PM PST -- logo centered in the sidebar header and in the phone top bar.
// v0.4.0 | 12/14/2026 11:00 PM PST -- adds the Settings link under Newsletter.
// v0.3.0 | 12/14/2026 10:30 PM PST -- logo order: the project's own logo, then the platform logo from the admin Settings, then the business name.
// v0.2.0 | 12/14/2026 9:45 PM PST -- sidebar layout: the client's logo (or business name) top left, links Dashboard then Newsletter (when switched on), Sign out at the bottom; on phones it becomes a top bar with a menu button.
import { useEffect, useState } from 'react'
import { LEADS_ON } from '../lib/labels'
import { NavLink, Outlet } from 'react-router-dom'
import { BarChart3, FolderOpen, Globe, LayoutDashboard, LogOut, Mail, Menu, Settings, ShoppingBag, Star, Users, X } from 'lucide-react'
import { useSession } from '../lib/session'
import { canUse } from '../lib/types'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-indigo-100 hover:text-indigo-800'}`

export default function Layout() {
  const { project, signOut } = useSession()
  const [open, setOpen] = useState(false)
  const name = project ? project.name : 'Website Admin Portal'
  const title = project ? 'The ' + project.name.replace(/^the\s+/i, '') + ' Website Admin Portal' : 'Website Admin Portal'
  useEffect(() => {
    document.title = title
    return () => {
      document.title = 'Website Admin Portal'
    }
  }, [title])
  const hasNewsletter = !!project && project.modules.indexOf('newsletter') >= 0 && canUse(project, 'newsletter')
  const hasStore = !!project && project.modules.indexOf('store') >= 0 && canUse(project, 'store')
  const hasReports = !!project && project.modules.indexOf('store') >= 0 && canUse(project, 'reports')
  const hasDocs = !!project && project.modules.indexOf('documents') >= 0 && canUse(project, 'documents')
  const hasReviews = !!project && project.modules.indexOf('reviews') >= 0 && canUse(project, 'reviews')
  const hasLeads = LEADS_ON && !!project && project.modules.indexOf('forms') >= 0 && canUse(project, 'forms')
  const hasConnections = !!project && project.modules.indexOf('connections') >= 0 && canUse(project, 'connections')
  const isOwner = !!project && project.role !== 'employee'
  const showSettings = !!project && (canUse(project, 'site-settings') || hasConnections || isOwner)

  const logoSrc = project ? project.logo_url || project.platform_logo_url || '' : ''
  const logo = logoSrc ? (
    <img src={logoSrc} alt={name} className="max-h-10 max-w-[180px] object-contain" />
  ) : (
      <span className="text-sm font-bold leading-tight text-slate-900">{title}</span>
    )

  const pill = (
    <span className="inline-flex items-center rounded-full border border-green-700 bg-green-100 px-3 py-0.5 text-xs font-semibold text-green-800">Portal Live</span>
  )

  const menu = (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
      <NavLink to="/" end className={linkClass} onClick={() => setOpen(false)}>
        <LayoutDashboard size={16} /> Dashboard
      </NavLink>
      {hasNewsletter && (
        <NavLink to="/email" className={linkClass} onClick={() => setOpen(false)}>
          <Mail size={16} /> Email Manager
        </NavLink>
      )}
      {hasStore && (
        <NavLink to="/store" className={linkClass} onClick={() => setOpen(false)}>
          <ShoppingBag size={16} /> Shop Manager
        </NavLink>
      )}
      {hasReports && (
        <NavLink to="/reports" className={linkClass} onClick={() => setOpen(false)}>
          <BarChart3 size={16} /> Reports
        </NavLink>
      )}
      {hasDocs && (
        <NavLink to="/documents" className={linkClass} onClick={() => setOpen(false)}>
          <FolderOpen size={16} /> Documents
        </NavLink>
      )}
      {hasReviews && (
        <NavLink to="/reviews" className={linkClass} onClick={() => setOpen(false)}>
          <Star size={16} /> Review Manager
        </NavLink>
      )}
      {hasLeads && (
        <NavLink to="/leads" className={linkClass} onClick={() => setOpen(false)}>
          <Users size={16} /> Forms and Leads
        </NavLink>
      )}
    </nav>
  )

  const foot = (
    <div className="border-t border-slate-200 p-3">
      {showSettings && (
        <NavLink to="/settings" className={linkClass} onClick={() => setOpen(false)}>
          <Settings size={16} /> Settings
        </NavLink>
      )}
      {project?.site_url && (
        <a href={project.site_url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-indigo-100 hover:text-indigo-800">
          <Globe size={16} /> Live Website
        </a>
      )}
      <button onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-indigo-100 hover:text-indigo-800">
        <LogOut size={14} /> Sign out
      </button>
    </div>
  )

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white md:sticky md:top-0 md:flex md:h-screen">
        <div className="flex h-28 flex-col items-center justify-center gap-2 border-b border-slate-200 px-5">
          {logo}
          {pill}
        </div>
        {menu}
        {foot}
      </aside>
      <div className="md:hidden">
        <div className="relative flex flex-col items-center justify-center gap-1 border-b border-slate-200 bg-white px-4 py-2">
          {logo}
          {pill}
          <button onClick={() => setOpen(!open)} aria-label="Menu" className="absolute right-3 top-2 rounded-lg p-2 text-slate-600 hover:bg-slate-100">
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
        {open && (
          <div className="border-b border-slate-200 bg-white">
            {menu}
            {foot}
          </div>
        )}
      </div>
      <main className="min-w-0 flex-1">
        <div id="page-header-slot" />
        <div className="px-5 py-6 md:px-8 md:py-8">
          <div className="mx-auto max-w-4xl">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  )
}
