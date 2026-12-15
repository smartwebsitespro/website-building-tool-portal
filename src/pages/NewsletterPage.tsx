// NewsletterPage.tsx (client portal, src/pages)
// v0.2.0 | 12/14/2026 9:55 PM PST -- the real newsletter screen (needs worker v0.7.x): choose a list (tag) and see how many contacts it holds, write the email in the visual editor, send a test to one contact, pick a start time and speed, schedule, watch progress, cancel. Replaces the placeholder page.
import { useCallback, useEffect, useState } from 'react'
import { useSession } from '../lib/session'
import PageHeader from '../components/PageHeader'
import RichEditor from '../components/RichEditor'
import { Badge, Button, Card, Field, Notice, inputClass } from '../components/ui'

interface NlSend {
  id: string
  status: string
  subject: string
  tag: string
  total: number
  tagged: number
  failed: number
  next_run_at: number
  finished_at: number | null
  note: string | null
}

interface NlSettings {
  max_batch_size: number
  min_interval_min: number
  business_name: string
}

function whenText(sec: number | null) {
  return sec ? new Date(sec * 1000).toLocaleString() : '-'
}

function lengthText(count: number, batch: number, interval: number) {
  const batches = Math.ceil(count / Math.max(1, batch))
  if (batches <= 1) return 'Everyone gets it in one go.'
  const mins = (batches - 1) * interval
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return batches + ' batches, the last one about ' + (h > 0 ? h + ' h ' : '') + m + ' min after the first.'
}

export default function NewsletterPage() {
  const { project, call } = useSession()
  const enabled = !!project && project.modules.indexOf('newsletter') >= 0
  const [settings, setSettings] = useState<NlSettings | null>(null)
  const [tags, setTags] = useState<string[]>([])
  const [tag, setTag] = useState('')
  const [count, setCount] = useState<number | null>(null)
  const [fromName, setFromName] = useState('')
  const [subject, setSubject] = useState('')
  const [preview, setPreview] = useState('')
  const [body, setBody] = useState('')
  const [testEmail, setTestEmail] = useState('')
  const [startAt, setStartAt] = useState('')
  const [batch, setBatch] = useState(100)
  const [interval, setIntervalMin] = useState(30)
  const [sends, setSends] = useState<NlSend[]>([])
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const refresh = useCallback(async () => {
    if (!enabled) return
    try {
      const [s, t] = await Promise.all([call<{ sends: NlSend[] }>('GET', '/portal/newsletter/sends'), call<{ tags: string[] }>('GET', '/portal/newsletter/tags')])
      setSends(s.sends)
      setTags(t.tags)
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Could not load your newsletter data' })
    }
  }, [call, enabled])

  useEffect(() => {
    if (!enabled) return
    void refresh()
    const timer = window.setInterval(() => void refresh(), 20000)
    return () => window.clearInterval(timer)
  }, [enabled, refresh])

  useEffect(() => {
    if (!enabled) return
    call<NlSettings>('GET', '/portal/newsletter/settings')
      .then(r => {
        setSettings(r)
        setBatch(r.max_batch_size)
        setIntervalMin(r.min_interval_min)
      })
      .catch(() => setSettings(null))
  }, [call, enabled])

  const act = async (label: string, fn: () => Promise<string>) => {
    setBusy(label)
    setMsg(null)
    try {
      setMsg({ tone: 'ok', text: await fn() })
      await refresh()
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'That did not work' })
    } finally {
      setBusy('')
    }
  }

  const pickTag = async (name: string) => {
    setTag(name)
    setCount(null)
    if (!name) return
    try {
      const r = await call<{ count: number }>('GET', '/portal/newsletter/audience?tag=' + encodeURIComponent(name))
      setCount(r.count)
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Could not count the contacts' })
    }
  }

  const hasBody = body.replace(/<[^>]*>/g, '').trim() !== '' || /<img/i.test(body)
  const ready = subject.trim() !== '' && hasBody
  const maxBatch = settings ? settings.max_batch_size : 100
  const minInterval = settings ? settings.min_interval_min : 30

  const sendTest = () =>
    void act('test', async () => {
      const r = await call<{ message: string }>('POST', '/portal/newsletter/test', { email: testEmail.trim(), subject, preview, body, fromName })
      return r.message
    })

  const schedule = () => {
    if (!window.confirm('Send this newsletter to ' + (count === null ? 'everyone' : count + ' contacts') + ' in the list ' + tag + '? Real emails will go out.')) return
    void act('schedule', async () => {
      const r = await call<{ total: number; batches: number; estimated_last_batch_at: number }>('POST', '/portal/newsletter/sends', {
        subject,
        preview,
        body,
        tag,
        fromName,
        startAt: startAt ? new Date(startAt).toISOString() : undefined,
        batchSize: batch,
        intervalMin: interval,
      })
      return 'Scheduled for ' + r.total + ' contacts in ' + r.batches + ' batch(es). The last batch goes out about ' + whenText(r.estimated_last_batch_at) + '.'
    })
  }

  const cancel = (id: string) => {
    if (!window.confirm('Cancel this send? Contacts who already received it cannot be undone.')) return
    void act('cancel', async () => {
      await call('POST', '/portal/newsletter/sends/' + id + '/cancel')
      return 'Cancelled.'
    })
  }

  if (!project) return null

  if (!enabled) {
    return (
      <div>
        <PageHeader title="Newsletter" description="Write an email and send it to one of your lists." />
        <Card>
          <p className="text-sm text-slate-500">The newsletter tool is not turned on for your site.</p>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Newsletter" description="Write an email, send a test, then send it to one of your lists at a pace that protects your sender reputation." />
      {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
      <Card title="1. Who gets it">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="List (tag)" hint={count === null ? 'Choose one of your lists' : count + ' contacts are in this list'}>
            <select className={inputClass} value={tag} onChange={e => void pickTag(e.target.value)}>
              <option value="">Choose a list</option>
              {tags.map(t => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sender name" hint={settings ? 'Leave empty to use ' + settings.business_name : undefined}>
            <input className={inputClass} value={fromName} onChange={e => setFromName(e.target.value)} />
          </Field>
        </div>
      </Card>
      <Card title="2. Write it">
        <Field label="Subject">
          <input className={inputClass} value={subject} onChange={e => setSubject(e.target.value)} />
        </Field>
        <Field label="Preview text" hint="The short line shown next to the subject in the inbox">
          <input className={inputClass} value={preview} onChange={e => setPreview(e.target.value)} />
        </Field>
        <RichEditor value={body} onChange={setBody} />
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Send a test to one contact" hint="The address must already be a contact in your account">
            <input className={inputClass} type="email" value={testEmail} onChange={e => setTestEmail(e.target.value)} />
          </Field>
          <div className="mb-3">
            <Button variant="secondary" onClick={sendTest} busy={busy === 'test'} disabled={!ready || testEmail.trim() === ''}>
              Send test
            </Button>
          </div>
        </div>
      </Card>
      <Card title="3. When and how fast">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Start" hint="Leave empty to start now">
            <input className={inputClass} type="datetime-local" value={startAt} onChange={e => setStartAt(e.target.value)} />
          </Field>
          <Field label="Contacts per batch" hint={'Up to ' + maxBatch}>
            <input className={inputClass} type="number" min={1} max={maxBatch} value={batch} onChange={e => setBatch(Number(e.target.value))} />
          </Field>
          <Field label="Minutes between batches" hint={'At least ' + minInterval + ', in steps of 5'}>
            <input className={inputClass} type="number" min={minInterval} step={5} value={interval} onChange={e => setIntervalMin(Number(e.target.value))} />
          </Field>
        </div>
        {count !== null && <p className="mb-3 text-xs text-slate-500">{lengthText(count, batch, interval)}</p>}
        <Button onClick={schedule} busy={busy === 'schedule'} disabled={!ready || tag === ''}>
          Schedule newsletter
        </Button>
      </Card>
      <Card title="Your newsletters">
        {sends.length === 0 ? (
          <p className="text-sm text-slate-400">Nothing sent yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-400">
                  <th className="py-1 pr-3">Status</th>
                  <th className="py-1 pr-3">Subject</th>
                  <th className="py-1 pr-3">List</th>
                  <th className="py-1 pr-3">Sent</th>
                  <th className="py-1 pr-3">Next batch / finished</th>
                  <th className="py-1"></th>
                </tr>
              </thead>
              <tbody>
                {sends.map(s => (
                  <tr key={s.id} className="border-t border-slate-100 align-top">
                    <td className="py-1 pr-3">
                      <Badge tone={s.status === 'done' ? 'green' : s.status === 'failed' || s.status === 'cancelled' ? 'red' : 'amber'}>{s.status}</Badge>
                    </td>
                    <td className="py-1 pr-3">{s.subject}</td>
                    <td className="py-1 pr-3">{s.tag}</td>
                    <td className="py-1 pr-3">
                      {s.tagged} / {s.total}
                      {s.failed > 0 ? ' (' + s.failed + ' skipped)' : ''}
                    </td>
                    <td className="py-1 pr-3">{s.status === 'sending' || s.status === 'scheduled' ? whenText(s.next_run_at) : whenText(s.finished_at)}</td>
                    <td className="py-1">
                      {(s.status === 'sending' || s.status === 'scheduled') && (
                        <Button variant="danger" onClick={() => cancel(s.id)}>
                          Cancel
                        </Button>
                      )}
                      {s.note && <div className="text-slate-400">{s.note}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
