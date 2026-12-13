export interface PortalProject {
  slug: string
  name: string
  build_type: 'worker' | 'wordpress' | 'woocommerce'
  status: string
  modules: string[]
  module_labels: Record<string, string>
  connected: boolean
}

export interface Connection {
  connected: boolean
  set_at: number | null
  can_replace: boolean
}
