// DocumentsPage.tsx (client portal, src/pages)
// v0.3.0 | 12/17/2026 12:05 AM PST -- folders can be renamed after the fact: pick a folder chip, then Rename folder (all its files move; naming it after an existing folder merges them) or Remove folder (keeps the files, just takes them out of the folder). Needs worker v0.9.1.
// v0.2.0 | 12/16/2026 11:50 PM PST -- thumbnails: image files show a small preview of the picture (images up to 3 MB; loaded one by one after the list appears), every other file shows a colored file-type tile (PDF, DOC, XLS, PPT, CSV, TXT, ZIP). Clicking the thumbnail opens the file.
// v0.1.0 | 12/16/2026 11:40 PM PST -- Document library (needs worker v0.9.0 and the Document library tool switched on for the project). Upload one or many files (button or drag and drop) into an optional folder, search, filter by folder, open PDFs and images, download, rename, move, delete, and switch a private share link on or off per file. Files are private: only signed-in users of this account can open them, unless a share link is on.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Copy, Download, ExternalLink, File as FileIcon, FileImage, FileSpreadsheet, FileText, Link2, Pencil, Trash2, Upload } from 'lucide-react'
import { API_BASE } from '../lib/api'
import { useSession } from '../lib/session'
import PageHeader from '../components/PageHeader'
import { Badge, Button, Card, Notice, Spinner, inputClass } from '../components/ui'

interface Doc {
  id: string
  name: string
  ext: string
  folder: string
  size: number
  created_at: number
  updated_at: number
  uploaded_by: string
  inline: boolean
  shared: boolean
  share_url: string | null
}
interface ListData {
  docs: Doc[]
  folders: string[]
  total: number
  used: number
  quota: number
  max_file: number
}

function sizeText(n: number): string {
  if (n < 1024) return n + ' B'
  if (n < 1024 * 1024) return Math.round(n / 1024) + ' KB'
  if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + ' MB'
  return (n / 1024 / 1024 / 1024).toFixed(2) + ' GB'
}

const IMG_EXT = ['png', 'jpg', 'jpeg', 'webp', 'gif']
const THUMB_MAX = 3 * 1024 * 1024

interface Tile {
  label: string
  box: string
  Icon: typeof FileText
}

function tileFor(ext: string): Tile {
  if (ext === 'pdf') return { label: 'PDF', box: 'border-red-200 bg-red-50 text-red-600', Icon: FileText }
  if (ext === 'doc' || ext === 'docx') return { label: 'DOC', box: 'border-blue-200 bg-blue-50 text-blue-600', Icon: FileText }
  if (ext === 'xls' || ext === 'xlsx') return { label: 'XLS', box: 'border-emerald-200 bg-emerald-50 text-emerald-600', Icon: FileSpreadsheet }
  if (ext === 'csv') return { label: 'CSV', box: 'border-emerald-200 bg-emerald-50 text-emerald-600', Icon: FileSpreadsheet }
  if (ext === 'ppt' || ext === 'pptx') return { label: 'PPT', box: 'border-orange-200 bg-orange-50 text-orange-600', Icon: FileText }
  if (ext === 'txt' || ext === 'rtf') return { label: 'TXT', box: 'border-slate-200 bg-slate-50 text-slate-600', Icon: FileText }
  if (ext === 'zip') return { label: 'ZIP', box: 'border-amber-200 bg-amber-50 text-amber-600', Icon: FileIcon }
  if (IMG_EXT.indexOf(ext) >= 0) return { label: ext === 'jpeg' ? 'JPG' : ext.toUpperCase(), box: 'border-purple-200 bg-purple-50 text-purple-600', Icon: FileImage }
  return { label: ext.toUpperCase().slice(0, 4), box: 'border-slate-200 bg-slate-50 text-slate-600', Icon: FileIcon }
}

function Thumb({ d, src, onOpen }: { d: Doc; src?: string; onOpen: () => void }) {
  if (src) {
    return (
      <button onClick={onOpen} title="Open" className="shrink-0">
        <img src={src} alt="" className="h-12 w-12 rounded-lg border border-slate-200 bg-slate-50 object-cover" />
      </button>
    )
  }
  const t = tileFor(d.ext)
  return (
    <button onClick={onOpen} title={d.inline ? 'Open' : 'Download'} className={'flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border ' + t.box}>
      <t.Icon size={18} />
      <span className="mt-0.5 text-[9px] font-bold leading-none">{t.label}</span>
    </button>
  )
}

export default function DocumentsPage() {
  const { call, token } = useSession()
  const [data, setData] = useState<ListData | null>(null)
  const [q, setQ] = useState('')
  const [folder, setFolder] = useState('')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [progress, setProgress] = useState('')
  const [upFolder, setUpFolder] = useState('')
  const [newFolder, setNewFolder] = useState('')
  const [drag, setDrag] = useState(false)
  const [editId, setEditId] = useState('')
  const [editName, setEditName] = useState('')
  const [editFolder, setEditFolder] = useState('')
  const [rowBusy, setRowBusy] = useState('')
  const [folderEdit, setFolderEdit] = useState(false)
  const [folderName, setFolderName] = useState('')
  const pick = useRef<HTMLInputElement | null>(null)
  const [thumbs, setThumbs] = useState<Record<string, string>>({})
  const tried = useRef<Set<string>>(new Set())
  const made = useRef<string[]>([])

  const load = useCallback(async () => {
    try {
      const r = await call<ListData>('GET', '/portal/docs?q=' + encodeURIComponent(q.trim()) + '&folder=' + encodeURIComponent(folder))
      setData(r)
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not load the documents' })
    } finally {
      setLoading(false)
    }
  }, [call, q, folder])

  useEffect(() => {
    const t = window.setTimeout(() => void load(), q ? 250 : 0)
    return () => window.clearTimeout(t)
  }, [load, q])

  useEffect(() => {
    if (!data) return
    let stop = false
    const todo = data.docs.filter(d => IMG_EXT.indexOf(d.ext) >= 0 && d.size <= THUMB_MAX && !tried.current.has(d.id))
    void (async () => {
      for (const d of todo) {
        if (stop) return
        tried.current.add(d.id)
        try {
          const res = await fetch(API_BASE + '/portal/docs/' + d.id + '/download?open=1', { headers: { Authorization: 'Bearer ' + token } })
          if (!res.ok) continue
          const url = URL.createObjectURL(await res.blob())
          made.current.push(url)
          setThumbs(prev => ({ ...prev, [d.id]: url }))
        } catch {
          // the plain file tile stays
        }
      }
    })()
    return () => {
      stop = true
    }
  }, [data, token])

  useEffect(() => {
    const urls = made.current
    return () => urls.forEach(u => URL.revokeObjectURL(u))
  }, [])

  const upload = async (files: File[]) => {
    if (files.length === 0) return
    const target = upFolder === '__new' ? newFolder.trim() : upFolder
    const problems: string[] = []
    let done = 0
    for (let i = 0; i < files.length; i++) {
      const f = files[i]
      setProgress('Uploading ' + (i + 1) + ' of ' + files.length + ': ' + f.name)
      if (data && f.size > data.max_file) {
        problems.push(f.name + ' is larger than ' + sizeText(data.max_file))
        continue
      }
      const fd = new FormData()
      fd.append('file', f)
      if (target) fd.append('folder', target)
      try {
        const res = await fetch(API_BASE + '/portal/docs/upload', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd })
        let out: { ok?: boolean; error?: string } = {}
        try {
          out = await res.json()
        } catch {
          out = {}
        }
        if (!res.ok || out.ok === false) problems.push(f.name + ': ' + (out.error ?? 'the upload did not work'))
        else done++
      } catch {
        problems.push(f.name + ': the upload did not work')
      }
    }
    setProgress('')
    if (pick.current) pick.current.value = ''
    await load()
    if (problems.length === 0) setNotice({ tone: 'ok', text: done === 1 ? 'Uploaded 1 file.' : 'Uploaded ' + done + ' files.' })
    else setNotice({ tone: 'error', text: (done > 0 ? 'Uploaded ' + done + '. ' : '') + problems.join(' | ') })
  }

  const fetchFile = async (d: Doc, open: boolean) => {
    const win = open ? window.open('', '_blank') : null
    setRowBusy(d.id)
    try {
      const res = await fetch(API_BASE + '/portal/docs/' + d.id + '/download' + (open ? '?open=1' : ''), { headers: { Authorization: 'Bearer ' + token } })
      if (!res.ok) throw new Error('The file could not be loaded')
      const url = URL.createObjectURL(await res.blob())
      if (open && win) {
        win.location.href = url
      } else {
        const a = document.createElement('a')
        a.href = url
        a.download = d.name + '.' + d.ext
        a.click()
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (e) {
      if (win) win.close()
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'The file could not be loaded' })
    } finally {
      setRowBusy('')
    }
  }

  const change = async (d: Doc, body: Record<string, unknown>, okText?: string) => {
    setRowBusy(d.id)
    try {
      await call('PUT', '/portal/docs/' + d.id, body)
      await load()
      if (okText) setNotice({ tone: 'ok', text: okText })
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'That did not work' })
    } finally {
      setRowBusy('')
    }
  }

  const remove = async (d: Doc) => {
    if (!window.confirm('Delete "' + d.name + '.' + d.ext + '"? This cannot be undone' + (d.shared ? ', and its share link will stop working.' : '.'))) return
    setRowBusy(d.id)
    try {
      await call('DELETE', '/portal/docs/' + d.id)
      await load()
      setNotice({ tone: 'ok', text: 'Deleted.' })
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not delete' })
    } finally {
      setRowBusy('')
    }
  }

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      setNotice({ tone: 'ok', text: 'Link copied.' })
    } catch {
      window.prompt('Copy this link', url)
    }
  }

  const startEdit = (d: Doc) => {
    setEditId(d.id)
    setEditName(d.name)
    setEditFolder(d.folder)
  }
  const saveEdit = async (d: Doc) => {
    await change(d, { name: editName, folder: editFolder }, 'Saved.')
    setEditId('')
  }

  const renameFolder = async (to: string) => {
    setRowBusy('folder')
    try {
      const r = await call<{ folder: string }>('PUT', '/portal/docs/folder', { from: folder, to })
      setFolderEdit(false)
      setFolder(r.folder || '')
      await load()
      setNotice({ tone: 'ok', text: to.trim() ? 'Folder renamed.' : 'Folder removed. Its files are still here, with no folder.' })
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Could not change the folder' })
    } finally {
      setRowBusy('')
    }
  }

  const removeFolder = () => {
    if (window.confirm('Remove the folder "' + folder + '"? The files stay, they just will not be in a folder any more.')) void renameFolder('')
  }

  const pct = data ? Math.min(100, Math.round((data.used / data.quota) * 100)) : 0
  const chip = (id: string, text: string) => (
    <button key={id} onClick={() => setFolder(id)} className={'rounded-full px-3 py-1 text-xs font-medium ' + (folder === id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')}>
      {text}
    </button>
  )

  return (
    <div>
      <PageHeader title="Documents" description="Keep your files in one place, find them fast, and share a private link when you need to." />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <Card title="Upload">
        <div
          onDragOver={e => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); void upload(Array.from(e.dataTransfer.files)) }}
          className={'mb-3 flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center ' + (drag ? 'border-indigo-400 bg-indigo-50' : 'border-slate-300 bg-slate-50')}
        >
          <Upload size={22} className="mb-2 text-slate-400" />
          <p className="mb-2 text-sm text-slate-600">Drag files here, or</p>
          <input ref={pick} type="file" multiple className="hidden" onChange={e => void upload(Array.from(e.target.files ?? []))} />
          <Button disabled={!!progress} busy={!!progress} onClick={() => pick.current?.click()}>Choose files</Button>
          {progress && <p className="mt-2 text-xs text-slate-500">{progress}</p>}
          <p className="mt-2 text-xs text-slate-400">PDF, Word, Excel, PowerPoint, CSV, text, ZIP and images. Up to {data ? sizeText(data.max_file) : '25 MB'} each.</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <div className="mb-1 text-xs font-semibold text-slate-600">Put new files in folder</div>
            <select className={inputClass} value={upFolder} onChange={e => setUpFolder(e.target.value)}>
              <option value="">No folder</option>
              {(data?.folders ?? []).map(f => <option key={f} value={f}>{f}</option>)}
              <option value="__new">New folder...</option>
            </select>
          </div>
          {upFolder === '__new' && (
            <div>
              <div className="mb-1 text-xs font-semibold text-slate-600">New folder name</div>
              <input className={inputClass} value={newFolder} maxLength={40} onChange={e => setNewFolder(e.target.value)} placeholder="For example Contracts" />
            </div>
          )}
        </div>
      </Card>

      <Card title={'Your files' + (data ? ' (' + data.total + ')' : '')}>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <input className={inputClass + ' max-w-xs'} placeholder="Search by name or folder..." value={q} onChange={e => setQ(e.target.value)} />
          {data && (
            <div className="ml-auto min-w-[10rem] text-xs text-slate-500">
              {sizeText(data.used)} of {sizeText(data.quota)} used
              <div className="mt-1 h-1.5 rounded bg-slate-100"><div className={'h-1.5 rounded ' + (pct > 90 ? 'bg-red-500' : 'bg-indigo-500')} style={{ width: Math.max(pct, data.used > 0 ? 2 : 0) + '%' }} /></div>
            </div>
          )}
        </div>
        {data && data.folders.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {chip('', 'All')}
            {data.folders.map(f => chip(f, f))}
            {chip('__none', 'No folder')}
          </div>
        )}
        {folder && folder !== '__none' && (
          <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
            {folderEdit ? (
              <>
                <input className={inputClass + ' max-w-xs'} value={folderName} maxLength={40} onChange={e => setFolderName(e.target.value)} />
                <Button busy={rowBusy === 'folder'} disabled={!folderName.trim()} onClick={() => void renameFolder(folderName)}>Save name</Button>
                <Button variant="secondary" onClick={() => setFolderEdit(false)}>Cancel</Button>
              </>
            ) : (
              <>
                <span className="text-slate-500">Folder: <b>{folder}</b></span>
                <button className="inline-flex items-center gap-1 text-indigo-600 hover:underline" onClick={() => { setFolderName(folder); setFolderEdit(true) }}><Pencil size={13} /> Rename folder</button>
                <button className="text-red-600 hover:underline" onClick={removeFolder}>Remove folder (keep files)</button>
              </>
            )}
          </div>
        )}
        {loading && <Spinner label="Loading your files" />}
        {!loading && data && data.docs.length === 0 && <p className="text-sm text-slate-400">{data.total === 0 ? 'No files yet. Upload your first one above.' : 'No files match.'}</p>}
        {!loading && data && data.docs.length > 0 && (
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {data.docs.map(d => (
              <div key={d.id} className="p-3">
                {editId === d.id ? (
                  <div className="flex flex-wrap items-end gap-3">
                    <div>
                      <div className="mb-1 text-xs font-semibold text-slate-600">Name</div>
                      <input className={inputClass} value={editName} maxLength={120} onChange={e => setEditName(e.target.value)} />
                    </div>
                    <div>
                      <div className="mb-1 text-xs font-semibold text-slate-600">Folder</div>
                      <input className={inputClass} list="doc-folders" value={editFolder} maxLength={40} onChange={e => setEditFolder(e.target.value)} placeholder="No folder" />
                      <datalist id="doc-folders">{data.folders.map(f => <option key={f} value={f} />)}</datalist>
                    </div>
                    <Button busy={rowBusy === d.id} onClick={() => void saveEdit(d)}>Save</Button>
                    <Button variant="secondary" onClick={() => setEditId('')}>Cancel</Button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <Thumb d={d} src={thumbs[d.id]} onOpen={() => void fetchFile(d, d.inline)} />
                    <div className="min-w-0 flex-1">
                      <button className="max-w-full truncate text-left text-sm font-semibold text-slate-800 hover:text-indigo-600 hover:underline" onClick={() => void fetchFile(d, d.inline)}>
                        {d.name}.{d.ext}
                      </button>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span>{sizeText(d.size)}</span>
                        <span>{d.created_at ? new Date(d.created_at * 1000).toLocaleDateString() : ''}</span>
                        {d.folder && <Badge tone="slate">{d.folder}</Badge>}
                        {d.shared && <Badge tone="blue">shared</Badge>}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      {d.inline && <button title="Open" className="rounded p-2 text-slate-500 hover:bg-slate-100" onClick={() => void fetchFile(d, true)}><ExternalLink size={16} /></button>}
                      <button title="Download" className="rounded p-2 text-slate-500 hover:bg-slate-100" onClick={() => void fetchFile(d, false)}><Download size={16} /></button>
                      <button title="Rename or move" className="rounded p-2 text-slate-500 hover:bg-slate-100" onClick={() => startEdit(d)}><Pencil size={16} /></button>
                      <button title={d.shared ? 'Stop sharing' : 'Create a share link'} disabled={rowBusy === d.id} className={'rounded p-2 hover:bg-slate-100 ' + (d.shared ? 'text-indigo-600' : 'text-slate-500')} onClick={() => void change(d, { share: !d.shared }, d.shared ? 'Sharing stopped. The old link no longer works.' : 'Share link created. Anyone with the link can open this file.')}><Link2 size={16} /></button>
                      <button title="Delete" disabled={rowBusy === d.id} className="rounded p-2 text-red-500 hover:bg-red-50" onClick={() => void remove(d)}><Trash2 size={16} /></button>
                    </div>
                  </div>
                )}
                {d.shared && d.share_url && editId !== d.id && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-indigo-50/60 px-3 py-2 text-xs text-slate-600">
                    <span className="min-w-0 flex-1 truncate">Share link: {d.share_url}</span>
                    <button className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline" onClick={() => void copy(d.share_url as string)}><Copy size={13} /> Copy</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
