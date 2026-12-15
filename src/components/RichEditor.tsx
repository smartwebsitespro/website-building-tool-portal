// RichEditor.tsx (src/components, used by BOTH the admin app and the client portal; keep the two copies identical)
// v1.0.0 | 12/14/2026 9:45 PM PST -- WYSIWYG email body editor with no extra packages: bold, italic, underline, headings, paragraph, bullet and numbered lists, alignment, link, image by address, call-to-action button, divider, clear formatting, undo, redo and a HTML source switch. Pasting is always plain text so no messy styles come in.
import { useEffect, useRef, useState, type ClipboardEvent } from 'react'

const css = `
.wbt-editor { font-size: 15px; line-height: 1.55; color: #0f172a; }
.wbt-editor h1 { font-size: 1.7em; font-weight: 700; margin: 0.6em 0 0.3em; }
.wbt-editor h2 { font-size: 1.35em; font-weight: 700; margin: 0.6em 0 0.3em; }
.wbt-editor p { margin: 0 0 0.8em; }
.wbt-editor ul { list-style: disc; margin: 0 0 0.8em 1.5em; }
.wbt-editor ol { list-style: decimal; margin: 0 0 0.8em 1.5em; }
.wbt-editor a { color: #4f46e5; text-decoration: underline; }
.wbt-editor img { max-width: 100%; height: auto; }
.wbt-editor hr { margin: 1em 0; border: 0; border-top: 1px solid #cbd5e1; }
`

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function Tb({ label, title, onClick }: { label: string; title: string; onClick: () => void }) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={e => e.preventDefault()}
      onClick={onClick}
      className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
    >
      {label}
    </button>
  )
}

export default function RichEditor({ value, onChange, minHeight = 280 }: { value: string; onChange: (html: string) => void; minHeight?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const last = useRef<string | null>(null)
  const saved = useRef<Range | null>(null)
  const [source, setSource] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (el && value !== last.current) {
      el.innerHTML = value
      last.current = value
    }
  }, [value])

  const emit = () => {
    const el = ref.current
    if (!el) return
    last.current = el.innerHTML
    onChange(el.innerHTML)
  }

  const remember = () => {
    const s = window.getSelection()
    if (s && s.rangeCount > 0 && ref.current && s.anchorNode && ref.current.contains(s.anchorNode)) saved.current = s.getRangeAt(0).cloneRange()
  }

  const restore = () => {
    ref.current?.focus()
    const s = window.getSelection()
    if (s && saved.current) {
      s.removeAllRanges()
      s.addRange(saved.current)
    }
  }

  const cmd = (name: string, arg?: string) => {
    ref.current?.focus()
    document.execCommand(name, false, arg)
    emit()
  }

  const insertHtml = (html: string) => {
    restore()
    document.execCommand('insertHTML', false, html)
    emit()
  }

  const addLink = () => {
    remember()
    const url = window.prompt('Link address', 'https://')
    if (!url || url === 'https://') return
    restore()
    document.execCommand('createLink', false, url)
    emit()
  }

  const addImage = () => {
    remember()
    const url = window.prompt('Image address (it must start with https://)', 'https://')
    if (!url || url === 'https://') return
    insertHtml('<img src="' + esc(url) + '" alt="" style="max-width:100%;height:auto" />')
  }

  const addButton = () => {
    remember()
    const label = window.prompt('Button text', 'Learn more')
    if (!label) return
    const url = window.prompt('Where should the button go?', 'https://')
    if (!url || url === 'https://') return
    insertHtml(
      '<a href="' + esc(url) + '" style="display:inline-block;background:#4f46e5;color:#ffffff;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:bold">' + esc(label) + '</a>',
    )
  }

  const onPaste = (e: ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault()
    const text = e.clipboardData.getData('text/plain')
    document.execCommand('insertText', false, text)
    emit()
  }

  return (
    <div className="mb-3 overflow-hidden rounded-lg border border-slate-300 bg-white">
      <style>{css}</style>
      <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50 p-2">
        <Tb label="B" title="Bold" onClick={() => cmd('bold')} />
        <Tb label="I" title="Italic" onClick={() => cmd('italic')} />
        <Tb label="U" title="Underline" onClick={() => cmd('underline')} />
        <Tb label="H1" title="Big heading" onClick={() => cmd('formatBlock', '<h1>')} />
        <Tb label="H2" title="Smaller heading" onClick={() => cmd('formatBlock', '<h2>')} />
        <Tb label="Text" title="Normal paragraph" onClick={() => cmd('formatBlock', '<p>')} />
        <Tb label="Bullets" title="Bullet list" onClick={() => cmd('insertUnorderedList')} />
        <Tb label="Numbers" title="Numbered list" onClick={() => cmd('insertOrderedList')} />
        <Tb label="Left" title="Align left" onClick={() => cmd('justifyLeft')} />
        <Tb label="Center" title="Align center" onClick={() => cmd('justifyCenter')} />
        <Tb label="Right" title="Align right" onClick={() => cmd('justifyRight')} />
        <Tb label="Link" title="Make the selected text a link" onClick={addLink} />
        <Tb label="Image" title="Insert an image by its address" onClick={addImage} />
        <Tb label="Button" title="Insert a call-to-action button" onClick={addButton} />
        <Tb label="Line" title="Horizontal line" onClick={() => cmd('insertHorizontalRule')} />
        <Tb label="Clear" title="Remove formatting" onClick={() => cmd('removeFormat')} />
        <Tb label="Undo" title="Undo" onClick={() => cmd('undo')} />
        <Tb label="Redo" title="Redo" onClick={() => cmd('redo')} />
        <Tb label={source ? 'Visual' : 'HTML'} title="Switch between the visual editor and the HTML source" onClick={() => setSource(!source)} />
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        className="wbt-editor px-4 py-3 outline-none"
        style={{ minHeight: minHeight, display: source ? 'none' : 'block' }}
        onInput={emit}
        onPaste={onPaste}
        onBlur={remember}
        onKeyUp={remember}
        onMouseUp={remember}
      />
      {source && (
        <textarea
          className="block w-full px-4 py-3 font-mono text-xs outline-none"
          style={{ minHeight: minHeight }}
          value={value}
          onChange={e => onChange(e.target.value)}
        />
      )}
    </div>
  )
}
