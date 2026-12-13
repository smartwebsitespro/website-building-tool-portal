import { Link, Outlet } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useSession } from '../lib/session'

export default function Layout() {
  const { project, signOut } = useSession()
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <Link to="/" className="text-base font-bold text-slate-900">
            {project ? project.name : 'Your site portal'}
          </Link>
          <button onClick={signOut} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm text-slate-500 hover:bg-slate-100">
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-6">
        <Outlet />
      </main>
    </div>
  )
}
