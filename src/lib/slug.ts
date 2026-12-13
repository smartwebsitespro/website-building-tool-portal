// Works out which project this portal belongs to:
// 1) the first part of the address (client.websitebuildingtool.com), 2) ?slug=name in the address.
const RESERVED = ['admin', 'www', 'api', 'media', 'portal', 'thememaker', 'app']

export function detectSlug(): string {
  const host = window.location.hostname.toLowerCase()
  const apex = 'websitebuildingtool.com'
  if (host.endsWith('.' + apex)) {
    const label = host.slice(0, host.length - apex.length - 1)
    if (label && label.indexOf('.') < 0 && RESERVED.indexOf(label) < 0) return label
  }
  const q = new URLSearchParams(window.location.search).get('slug')
  return q ? q.trim().toLowerCase() : ''
}
