// PageHeader.tsx (src/components, used by BOTH the admin app and the client portal; keep the two copies identical)
// v1.1.0 | 12/16/2026 9:30 PM PST -- full-width gradient band at the top of every page, the same height as the logo box in the sidebar (7rem). In the portal it is drawn into the 'page-header-slot' that Layout.tsx puts above the page; anywhere without that slot (the admin app) it falls back to a rounded band in the page.
// v1.0.0 | 12/14/2026 9:45 PM PST -- the standard page header: title, optional description, optional action buttons on the right.
import { useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

interface Props {
  title: string
  description?: string
  actions?: ReactNode
}

function Band({ title, description, actions }: Props) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-indigo-900 to-indigo-700 px-5 text-white md:px-8">
      <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-indigo-400/20 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-sky-400/10 blur-2xl" />
      <div className="relative flex min-h-24 flex-wrap items-center justify-between gap-3 py-4 md:h-28 md:py-0">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight">{title}</h1>
          {description && <p className="mt-1 text-sm text-indigo-100/90">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2 rounded-xl bg-white/10 p-1.5 backdrop-blur">{actions}</div>}
      </div>
    </div>
  )
}

export default function PageHeader(props: Props) {
  const [slot, setSlot] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    setSlot(document.getElementById('page-header-slot'))
  }, [])
  if (slot) return createPortal(<Band {...props} />, slot)
  return (
    <div className="mb-6 overflow-hidden rounded-xl">
      <Band {...props} />
    </div>
  )
}
