// EmailTemplatesPage.tsx (client portal, src/pages)
// v0.1.0 | 12/17/2026 6:02 PM PST -- placeholder for WooCommerce Email Templates (opened from the Email Manager). Nothing to set up yet.
import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader'
import { Card } from '../components/ui'

export default function EmailTemplatesPage() {
  return (
    <div>
      <PageHeader title="WooCommerce Email Templates" description="The order emails your customers receive from your shop." />
      <Card title="Coming soon">
        <p className="mb-4 text-sm text-slate-600">This is where you will design the emails your customers get when they order, such as order received, shipped and refunded. It is not ready yet.</p>
        <Link to="/email" className="text-sm font-semibold text-indigo-600 hover:underline">Back to Email Manager</Link>
      </Card>
    </div>
  )
}
