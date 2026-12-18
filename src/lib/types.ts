// types.ts (client portal, src/lib)
// v0.5.0 | 12/18/2026 1:13 AM PST -- PortalProject gets brand {color, tagline, favicon_url}.
// v0.4.2 | 12/17/2026 8:45 PM PST -- PortalProject gets site_url (the live website address).
// v0.4.1 | 12/17/2026 1:38 AM PST -- role can be admin (admins use every tool like owners).
// v0.4.0 | 12/17/2026 12:59 AM PST -- PortalProject gets role, perms and user (who is signed in and which tools they may use); canUse() answers 'may this person use this tool'. Owners can use everything.
// v0.3.0 | 12/14/2026 10:30 PM PST -- PortalProject gets platform_logo_url (fallback logo from the admin Settings).
// v0.2.0 | 12/14/2026 9:45 PM PST -- PortalProject gets logo_url (shown top left in the sidebar).
export interface PortalProject {
  slug: string
  name: string
  build_type: 'worker' | 'wordpress' | 'woocommerce'
  site_url?: string | null
  brand?: { color: string | null; tagline: string; favicon_url: string | null } | null
  status: string
  modules: string[]
  module_labels: Record<string, string>
  connected: boolean
  logo_url?: string | null
  platform_logo_url?: string | null
  role?: 'owner' | 'admin' | 'employee'
  perms?: string[]
  user?: { email: string; name: string }
}

export interface Connection {
  connected: boolean
  set_at: number | null
  can_replace: boolean
}

export function canUse(p: PortalProject | null, key: string): boolean {
  if (!p) return false
  if (p.role !== 'employee') return true
  return (p.perms ?? []).indexOf(key) >= 0
}
