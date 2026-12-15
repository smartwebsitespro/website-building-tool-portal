// PageHeader.tsx (src/components, used by BOTH the admin app and the client portal; keep the two copies identical)
// v1.0.0 | 12/14/2026 9:45 PM PST -- the standard page header: title, optional description, optional action buttons on the right.
import type { ReactNode } from 'react'

export default function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
