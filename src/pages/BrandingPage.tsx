// BrandingPage.tsx (client portal, src/pages)
// v0.1.0 | 12/17/2026 6:02 PM PST -- Branding: the logo upload, moved here from the old Settings page (SettingsPage v0.1.0). Same logo upload, preview and remove. Opened from the Branding card on Settings.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../lib/session'
import { uploadImage } from '../lib/upload'
import PageHeader from '../components/PageHeader'
import { Button, Card, Notice } from '../components/ui'

export default function BrandingPage() {
  const { project, token, call, reload } = useSession()
  const [file, setFile] = useState<File | null>(null)
  const [inputKey, setInputKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  if (!project) return null
  const logo = project.logo_url || ''

  const upload = async () => {
    if (!file) return
    setBusy(true)
    setMsg(null)
    try {
      const url = await uploadImage(token, file)
      await call('PUT', '/portal/settings', { logo_url: url })
      await reload()
      setFile(null)
      setInputKey(inputKey + 1)
      setMsg({ tone: 'ok', text: 'Your logo is saved. It now shows top left.' })
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'The upload did not work' })
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!window.confirm('Remove your logo?')) return
    setBusy(true)
    setMsg(null)
    try {
      await call('PUT', '/portal/settings', { logo_url: '' })
      await reload()
      setMsg({ tone: 'ok', text: 'Your logo was removed.' })
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Could not remove the logo' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="Branding" description="Make this portal your own." />
      <div className="mb-3">
        <Link to="/settings" className="text-sm font-semibold text-indigo-600 hover:underline">Back to Settings</Link>
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <Card title="Logo">
        <p className="mb-4 text-sm text-slate-600">Your logo is shown top left in this portal, where your business name is now.</p>
        <div className="mb-4 flex h-24 items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4">
          {logo ? <img src={logo} alt="Your logo" className="max-h-16 max-w-[260px] object-contain" /> : <span className="text-sm text-slate-400">No logo yet. Your business name is shown instead.</span>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            key={inputKey}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            onChange={e => setFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)}
            className="text-sm"
          />
          <Button onClick={() => void upload()} busy={busy} disabled={!file}>
            Upload logo
          </Button>
          {logo && (
            <Button variant="danger" onClick={() => void remove()} disabled={busy}>
              Remove logo
            </Button>
          )}
        </div>
        <p className="mt-3 text-xs text-slate-400">PNG, JPG, WEBP, GIF or SVG, up to 2 MB. A wide logo with a transparent background looks best.</p>
      </Card>
    </div>
  )
}
