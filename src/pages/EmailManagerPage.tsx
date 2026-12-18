// EmailManagerPage.tsx (client portal, src/pages)
// v0.2.0 | 12/17/2026 8:45 PM PST -- the WooCommerce Email Templates card shows only for WooCommerce sites that have Shop Manager switched on.
// v0.1.0 | 12/17/2026 6:02 PM PST -- Email Manager: a page of cards. Newsletter opens the newsletter page; WooCommerce Email Templates (shops with WooCommerce only) opens a placeholder page for now.
import { Link } from 'react-router-dom'
import { FileText, Mail } from 'lucide-react'
import { useSession } from '../lib/session'
import PageHeader from '../components/PageHeader'
import { Badge } from '../components/ui'

const cardClass = 'rounded-xl border border-slate-200 bg-white p-4 hover:border-indigo-300 hover:bg-indigo-50/40'

export default function EmailManagerPage() {
  const { project } = useSession()
  if (!project) return null
  const woo = project.build_type === 'woocommerce' && project.modules.indexOf('store') >= 0
  return (
    <div>
      <PageHeader title="Email Manager" description="Everything about the emails your business sends." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/email/newsletter" className={cardClass}>
          <div className="mb-1 flex items-center gap-2 text-sm font-bold">
            <Mail size={16} className="text-indigo-600" /> Newsletter
          </div>
          <p className="text-xs text-slate-500">Write an email, send a test, then send it to one of your lists.</p>
        </Link>
        {woo && (
          <Link to="/email/woocommerce-templates" className={cardClass}>
            <div className="mb-1 flex items-center gap-2 text-sm font-bold">
              <FileText size={16} className="text-indigo-600" /> WooCommerce Email Templates <Badge tone="slate">Coming soon</Badge>
            </div>
            <p className="text-xs text-slate-500">Design the order emails your customers receive from your shop.</p>
          </Link>
        )}
      </div>
    </div>
  )
}
