import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../lib/session'
import { detectSlug } from '../lib/slug'
import { Button, Field, Notice, inputClass } from '../components/ui'

export default function LoginPage() {
  const { signIn } = useSession()
  const navigate = useNavigate()
  const detected = detectSlug()
  const [slug, setSlug] = useState(detected)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await signIn(slug.trim().toLowerCase(), email.trim().toLowerCase(), code.trim().toUpperCase())
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto mt-[10vh] max-w-sm rounded-2xl border border-slate-200 bg-white p-7">
      <h1 className="mb-1 text-xl font-bold">Sign in</h1>
      <p className="mb-5 text-sm text-slate-500">Use the one-time code your web team gave you.</p>
      {error && <Notice tone="error">{error}</Notice>}
      <form onSubmit={submit}>
        {!detected && (
          <Field label="Site name" hint="The name in your portal address">
            <input className={inputClass} value={slug} onChange={e => setSlug(e.target.value)} required />
          </Field>
        )}
        <Field label="Your email">
          <input className={inputClass} type="email" value={email} onChange={e => setEmail(e.target.value)} required />
        </Field>
        <Field label="One-time code">
          <input className={inputClass} autoComplete="off" value={code} onChange={e => setCode(e.target.value)} required />
        </Field>
        <Button type="submit" busy={busy} disabled={!slug || !email || !code}>
          Sign in
        </Button>
      </form>
    </div>
  )
}
