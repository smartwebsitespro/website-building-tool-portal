// types.ts (client portal, src/lib)
// v0.3.0 | 12/14/2026 10:30 PM PST -- PortalProject gets platform_logo_url (fallback logo from the admin Settings).
// v0.2.0 | 12/14/2026 9:45 PM PST -- PortalProject gets logo_url (shown top left in the sidebar).
export interface PortalProject {
  slug: string
  name: string
  build_type: 'worker' | 'wordpress' | 'woocommerce'
  status: string
  modules: string[]
  module_labels: Record<string, string>
  connected: boolean
  logo_url?: string | null
  platform_logo_url?: string | null
}

export interface Connection {
  connected: boolean
  set_at: number | null
  can_replace: boolean
}
