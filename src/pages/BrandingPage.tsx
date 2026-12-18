// BrandingPage.tsx (client portal, src/pages)
// v0.2.0 | 12/18/2026 1:15 AM PST -- Branding is now a full page (needs worker v0.15.0): logo, main color (recolors the whole portal, with a live preview and a readability check), browser icon, tagline, business facts (name, phone, email, website, address, hours), social links and review links. Owners and admins only. Saved settings are also what a website can read later.
// v0.1.0 | 12/17/2026 6:02 PM PST -- Branding: the logo upload, moved here from the old Settings page.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../lib/session'
import { uploadImage } from '../lib/upload'
import { applyBrand, contrastWithWhite } from '../lib/brand'
import PageHeader from '../components/PageHeader'
import { Button, Card, Field, Notice, Spinner, inputClass } from '../components/ui'

interface BrandForm {
  color: string
  tagline: string
  business_name: string
  phone: string
  email: string
  website: string
  address: string
  hours: string
  facebook: string
  instagram: string
  x: string
  youtube: string
  tiktok: string
  linkedin: string
  google_reviews: string
  facebook_reviews: string
  favicon_url: string
}

const EMPTY: BrandForm = {
  color: '', tagline: '', business_name: '', phone: '', email: '', website: '', address: '', hours: '',
  facebook: '', instagram: '', x: '', youtube: '', tiktok: '', linkedin: '', google_reviews: '', facebook_reviews: '', favicon_url: '',
}

const SWATCHES: { name: string; hex: string }[] = [
  { name: 'Indigo', hex: '#4f46e5' },
  { name: 'Blue', hex: '#2563eb' },
  { name: 'Teal', hex: '#0d9488' },
  { name: 'Green', hex: '#15803d' },
  { name: 'Orange', hex: '#c2410c' },
  { name: 'Red', hex: '#dc2626' },
  { name: 'Purple', hex: '#7c3aed' },
  { name: 'Slate', hex: '#334155' },
]

const HEX = /^#[0-9a-fA-F]{6}$/

export default function BrandingPage() {
  const { project, token, call, reload } = useSession()
  const [form, setForm] = useState<BrandForm>(EMPTY)
  const [loaded, setLoaded] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [iconFile, setIconFile] = useState<File | null>(null)
  const [inputKey, setInputKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const savedBrand = useRef(project ? project.brand : null)
  savedBrand.current = project ? project.brand : null
  const isEmployee = !!project && project.role === 'employee'

  useEffect(() => {
    if (isEmployee) return
    let stop = false
    call<{ brand: BrandForm }>('GET', '/portal/brand')
      .then(r => {
        if (!stop) {
          setForm({ ...EMPTY, ...r.brand })
          setLoaded(true)
        }
      })
      .catch(e => {
        if (!stop) setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Could not load your branding' })
      })
    return () => {
      stop = true
    }
  }, [call, isEmployee])

  useEffect(() => {
    return () => applyBrand(savedBrand.current)
  }, [])

  if (!project) return null
  if (isEmployee) {
    return (
      <div>
        <PageHeader title="Branding" description="Make this portal your own." />
        <Notice tone="error">Only owners and admins can change branding. Ask the account owner.</Notice>
      </div>
    )
  }

  const logo = project.logo_url || ''
  const set = (k: keyof BrandForm, v: string) => setForm(f => ({ ...f, [k]: v }))
  const colorOk = form.color === '' || HEX.test(form.color)
  const tooLight = HEX.test(form.color) && contrastWithWhite(form.color) < 3

  const pickColor = (v: string) => {
    set('color', v)
    applyBrand({ color: HEX.test(v) ? v : null, favicon_url: form.favicon_url })
  }

  const run = async (fn: () => Promise<void>, okText: string) => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
      await reload()
      setMsg({ tone: 'ok', text: okText })
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'That did not work' })
    } finally {
      setBusy(false)
    }
  }

  const uploadLogo = () =>
    run(async () => {
      if (!file) return
      const url = await uploadImage(token, file)
      await call('PUT', '/portal/settings', { logo_url: url })
      setFile(null)
      setInputKey(k => k + 1)
    }, 'Your logo is saved. It now shows top left.')

  const removeLogo = () => {
    if (!window.confirm('Remove your logo?')) return
    void run(async () => {
      await call('PUT', '/portal/settings', { logo_url: '' })
    }, 'Your logo was removed.')
  }

  const uploadIcon = () =>
    run(async () => {
      if (!iconFile) return
      const url = await uploadImage(token, iconFile)
      await call('PUT', '/portal/brand', { favicon_url: url })
      set('favicon_url', url)
      setIconFile(null)
      setInputKey(k => k + 1)
    }, 'Your browser icon is saved.')

  const removeIcon = () =>
    run(async () => {
      await call('PUT', '/portal/brand', { favicon_url: '' })
      set('favicon_url', '')
    }, 'Your browser icon was removed.')

  const save = () =>
    run(async () => {
      const { favicon_url, ...rest } = form
      void favicon_url
      await call('PUT', '/portal/brand', rest)
    }, 'Your branding is saved.')

  const text = (k: keyof BrandForm, label: string, placeholder?: string, hint?: string) => (
    <Field label={label} hint={hint}>
      <input className={inputClass} value={form[k]} placeholder={placeholder} onChange={e => set(k, e.target.value)} />
    </Field>
  )

  return (
    <div>
      <PageHeader title="Branding" description="Make this portal your own." />
      <div className="mb-3">
        <Link to="/settings" className="text-sm font-semibold text-indigo-600 hover:underline">Back to Settings</Link>
      </div>
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      {!loaded && !msg && <Spinner label="Loading your branding" />}

      <Card title="Logo">
        <p className="mb-4 text-sm text-slate-600">Your logo is shown top left in this portal, where your business name is now.</p>
        <div className="mb-4 flex h-24 items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4">
          {logo ? <img src={logo} alt="Your logo" className="max-h-16 max-w-[260px] object-contain" /> : <span className="text-sm text-slate-400">No logo yet. Your business name is shown instead.</span>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input key={'logo' + inputKey} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" onChange={e => setFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)} className="text-sm" />
          <Button onClick={() => void uploadLogo()} busy={busy} disabled={!file}>Upload logo</Button>
          {logo && <Button variant="danger" onClick={removeLogo} disabled={busy}>Remove logo</Button>}
        </div>
        <p className="mt-3 text-xs text-slate-400">PNG, JPG, WebP, GIF or SVG, up to the size the upload allows.</p>
      </Card>

      <Card title="Main Color">
        <p className="mb-4 text-sm text-slate-600">Buttons, links and the menu highlight use this color. Pick one, see it change right away, then save.</p>
        <div className="mb-4 flex flex-wrap gap-2">
          {SWATCHES.map(s => (
            <button key={s.hex} type="button" title={s.name} onClick={() => pickColor(s.hex)} className={'h-8 w-8 rounded-full border-2 ' + (form.color.toLowerCase() === s.hex ? 'border-slate-900' : 'border-white shadow')} style={{ backgroundColor: s.hex }} aria-label={s.name} />
          ))}
        </div>
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">Pick any color</span>
            <input type="color" value={HEX.test(form.color) ? form.color : '#4f46e5'} onChange={e => pickColor(e.target.value)} className="h-10 w-16 cursor-pointer rounded border border-slate-300 bg-white p-1" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-slate-600">Or type it</span>
            <input className={inputClass + ' w-32'} value={form.color} placeholder="#4f46e5" onChange={e => pickColor(e.target.value.trim())} />
          </label>
          <Button variant="secondary" onClick={() => pickColor('')} disabled={busy || form.color === ''}>Use the standard color</Button>
        </div>
        {!colorOk && <p className="mb-2 text-sm text-red-600">Type a color like #4f46e5, with six letters or numbers after the #.</p>}
        {tooLight && <p className="mb-2 text-sm text-red-600">That color is too light for white button text. Pick a darker one.</p>}
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white">Sample button</span>
          <span className="text-sm font-semibold text-indigo-600">Sample link</span>
          <span className="rounded-lg bg-indigo-100 px-3 py-1 text-sm font-medium text-indigo-800">Sample highlight</span>
        </div>
      </Card>

      <Card title="Browser Icon">
        <p className="mb-4 text-sm text-slate-600">The small picture on the browser tab. A square PNG or SVG works best.</p>
        <div className="mb-4 flex h-16 items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4">
          {form.favicon_url ? <img src={form.favicon_url} alt="Your browser icon" className="h-8 w-8 object-contain" /> : <span className="text-sm text-slate-400">No icon yet. The standard icon is used.</span>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input key={'icon' + inputKey} type="file" accept="image/png,image/svg+xml,image/webp,image/gif,image/jpeg" onChange={e => setIconFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)} className="text-sm" />
          <Button onClick={() => void uploadIcon()} busy={busy} disabled={!iconFile}>Upload icon</Button>
          {form.favicon_url && <Button variant="danger" onClick={() => void removeIcon()} disabled={busy}>Remove icon</Button>}
        </div>
      </Card>

      <Card title="Tagline">
        {text('tagline', 'Short description', 'Belts that last a lifetime', 'Shown on your dashboard. 160 characters at most.')}
      </Card>

      <Card title="Business Facts">
        <div className="grid gap-x-4 sm:grid-cols-2">
          {text('business_name', 'Business name')}
          {text('phone', 'Phone')}
          {text('email', 'Email')}
          {text('website', 'Website', 'https://')}
        </div>
        {text('address', 'Address')}
        <Field label="Hours" hint="One line per day or group, for example Mon-Fri 9am-5pm.">
          <textarea className={inputClass} rows={4} value={form.hours} onChange={e => set('hours', e.target.value)} />
        </Field>
      </Card>

      <Card title="Social and Review Links">
        <p className="mb-3 text-sm text-slate-600">Full addresses starting with https://</p>
        <div className="grid gap-x-4 sm:grid-cols-2">
          {text('facebook', 'Facebook', 'https://facebook.com/...')}
          {text('instagram', 'Instagram', 'https://instagram.com/...')}
          {text('x', 'X', 'https://x.com/...')}
          {text('youtube', 'YouTube', 'https://youtube.com/...')}
          {text('tiktok', 'TikTok', 'https://tiktok.com/...')}
          {text('linkedin', 'LinkedIn', 'https://linkedin.com/...')}
          {text('google_reviews', 'Google reviews link')}
          {text('facebook_reviews', 'Facebook reviews link')}
        </div>
      </Card>

      <div className="mb-8 flex flex-wrap items-center gap-3">
        <Button onClick={() => void save()} busy={busy} disabled={!loaded || !colorOk || tooLight}>Save Branding</Button>
        <span className="text-xs text-slate-400">Saves the color, tagline, business facts and links. The logo and icon save when you upload them.</span>
      </div>
    </div>
  )
}
