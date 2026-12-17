// LoginPage.tsx (client portal, src/pages)
// v0.2.0 | 12/17/2026 12:59 AM PST -- sign in with your email and a 6-digit code that is emailed to you (10 minutes, one use). The old one-time invite code is still available under 'I have an invite code' for the first sign-in of a new account.
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../lib/session'
import { detectSlug } from '../lib/slug'
import { Button, Field, Notice, inputClass } from '../components/ui'

type Step = 'email' | 'code' | 'invite'

export default function LoginPage() {
  const { signIn, requestCode, signInWithCode } = useSession()
  const navigate = useNavigate()
  const detected = detectSlug()
  const [slug, setSlug] = useState(detected)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState<Step>('email')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const cleanSlug = slug.trim().toLowerCase()
  const cleanEmail = email.trim().toLowerCase()

  const send = async (e?: FormEvent) => {
    e?.preventDefault()
    setBusy(true)
    setError('')
    setInfo('')
    try {
      await requestCode(cleanSlug, cleanEmail)
      setStep('code')
      setCode('')
      setInfo('If that email has access, a 6-digit code is on its way. It works for 10 minutes.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the code')
    } finally {
      setBusy(false)
    }
  }

  const verify = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (step === 'invite') await signIn(cleanSlug, cleanEmail, code.trim().toUpperCase())
      else await signInWithCode(cleanSlug, cleanEmail, code.replace(/\s+/g, ''))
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
      <p className="mb-5 text-sm text-slate-500">
        {step === 'email' && 'Enter your email and we will send you a sign-in code.'}
        {step === 'code' && 'Enter the 6-digit code we emailed you.'}
        {step === 'invite' && 'Use the one-time invite code your web team gave you.'}
      </p>
      {error && <Notice tone="error">{error}</Notice>}
      {info && step === 'code' && <Notice tone="ok">{info}</Notice>}
      <form onSubmit={step === 'email' ? send : verify}>
        {!detected && step !== 'code' && (
          <Field label="Site name" hint="The name in your portal address">
            <input className={inputClass} value={slug} onChange={e => setSlug(e.target.value)} required />
          </Field>
        )}
        {step !== 'code' && (
          <Field label="Your email">
            <input className={inputClass} type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </Field>
        )}
        {step === 'code' && (
          <Field label="6-digit code" hint={'Sent to ' + cleanEmail}>
            <input className={inputClass} inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={code} onChange={e => setCode(e.target.value)} required />
          </Field>
        )}
        {step === 'invite' && (
          <Field label="One-time invite code">
            <input className={inputClass} autoComplete="off" value={code} onChange={e => setCode(e.target.value)} required />
          </Field>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {step === 'email' && <Button type="submit" busy={busy} disabled={!cleanSlug || !cleanEmail}>Email me a code</Button>}
          {step !== 'email' && <Button type="submit" busy={busy} disabled={!code.trim()}>Sign in</Button>}
          {step === 'code' && <button type="button" className="text-sm text-indigo-600 hover:underline" disabled={busy} onClick={() => void send()}>Send a new code</button>}
        </div>
      </form>
      <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-500">
        {step !== 'email' && <button className="hover:underline" onClick={() => { setStep('email'); setError(''); setInfo(''); setCode('') }}>Use a different email</button>}
        {step !== 'invite' && <button className="hover:underline" onClick={() => { setStep('invite'); setError(''); setInfo(''); setCode('') }}>I have an invite code</button>}
      </div>
    </div>
  )
}
