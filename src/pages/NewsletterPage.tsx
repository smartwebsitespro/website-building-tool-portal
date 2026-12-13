import { Link } from 'react-router-dom'
import { ArrowLeft, Mail } from 'lucide-react'
import { useSession } from '../lib/session'
import { Badge, Card } from '../components/ui'

export default function NewsletterPage() {
  const { project, connection } = useSession()
  if (!project) return null
  const enabled = project.modules.indexOf('newsletter') >= 0

  return (
    <div>
      <Link to="/" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> Your tools
      </Link>
      <Card title="Newsletter">
        {!enabled ? (
          <p className="text-sm text-slate-500">The newsletter tool is not turned on for your site.</p>
        ) : (
          <div className="text-sm text-slate-600">
            <div className="mb-3 flex items-center gap-2">
              <Mail size={18} className="text-indigo-600" />
              <Badge tone={connection?.connected ? 'green' : 'amber'}>{connection?.connected ? 'Account connected' : 'Waiting for connection'}</Badge>
            </div>
            <p>The guided newsletter screen is being finished. You will be able to choose a design, add your words and photo, pick who gets it, send yourself a test and send or schedule it, all on one page.</p>
          </div>
        )}
      </Card>
    </div>
  )
}
