// brand.ts (client portal, src/lib)
// v0.1.0 | 12/18/2026 1:13 AM PST -- branding helpers. applyBrand() recolors the whole portal from one main color (every indigo shade in the portal is a CSS variable, see tailwind.config.js and index.css; the chosen color is the 600 shade and the others are mixed with white or black) and swaps the small browser icon. bootBrand() reads the public brand of this portal's project before anyone signs in, so the sign-in page is themed too. contrastWithWhite() says how readable white text is on a color.
import { request } from './api'
import { detectSlug } from './slug'

export interface Brand {
  color?: string | null
  tagline?: string | null
  favicon_url?: string | null
}

const WHITE_MIX: Record<number, number> = { 50: 0.93, 100: 0.86, 200: 0.72, 300: 0.55, 400: 0.3, 500: 0.12 }
const BLACK_MIX: Record<number, number> = { 700: 0.15, 800: 0.32, 900: 0.48 }
const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]

type Rgb = [number, number, number]

function hexToRgb(hex: string): Rgb | null {
  const m = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/.exec(hex)
  if (!m) return null
  return [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)]
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]
}

export function contrastWithWhite(hex: string): number {
  const c = hexToRgb(hex)
  if (!c) return 21
  const lin = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  const l = 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
  return 1.05 / (l + 0.05)
}

function shade(base: Rgb, n: number): Rgb {
  if (WHITE_MIX[n] !== undefined) return mix(base, [255, 255, 255], WHITE_MIX[n])
  if (BLACK_MIX[n] !== undefined) return mix(base, [0, 0, 0], BLACK_MIX[n])
  return base
}

function setFavicon(url: string | null | undefined) {
  let link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  if (link.dataset.original === undefined) link.dataset.original = link.getAttribute('href') ?? ''
  if (url) {
    link.removeAttribute('type')
    link.href = url
  } else if (link.dataset.original) {
    link.href = link.dataset.original
  }
}

export function applyBrand(b: Brand | null | undefined) {
  const root = document.documentElement
  const base = b && b.color ? hexToRgb(b.color) : null
  SHADES.forEach(n => {
    if (base) {
      const c = shade(base, n)
      root.style.setProperty('--c-' + n, c[0] + ' ' + c[1] + ' ' + c[2])
    } else {
      root.style.removeProperty('--c-' + n)
    }
  })
  setFavicon(b ? b.favicon_url : null)
}

export async function bootBrand() {
  const slug = detectSlug()
  if (!slug) return
  try {
    const r = await request<{ brand: Brand }>('GET', '/public/brand/' + encodeURIComponent(slug))
    applyBrand(r.brand)
  } catch {
    /* no brand yet: the normal colors stay */
  }
}
