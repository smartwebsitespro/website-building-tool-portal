// upload.ts (client portal, src/lib)
// v0.1.0 | 12/14/2026 11:00 PM PST -- sends one image to the worker; the server saves it in the client's own logo folder on the media address and returns its public address.
import { API_BASE, ApiError } from './api'

export async function uploadImage(token: string, file: File): Promise<string> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch(API_BASE + '/portal/media/upload', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd })
  let data: { ok?: boolean; error?: string; url?: string } = {}
  try {
    data = await res.json()
  } catch {
    data = {}
  }
  if (!res.ok || data.ok === false || !data.url) throw new ApiError(data.error ?? 'The upload did not work', res.status)
  return data.url
}
