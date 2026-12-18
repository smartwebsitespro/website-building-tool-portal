// labels.ts (client portal, src/lib)
// v0.1.0 | 12/17/2026 6:02 PM PST -- the names the portal shows for the tools: Email Manager (newsletter tool), Shop Manager (store tool), Review Manager (reviews tool). The worker still sends the old names; this list wins.
const TOOL_LABELS: Record<string, string> = {
  newsletter: 'Email Manager',
  store: 'Shop Manager',
  reviews: 'Review Manager',
  forms: 'Forms and Leads',
}

// Switches. Forms and Leads is paused until it is defined; order numbers link to WordPress only once the right admin address is known.
export const LEADS_ON = false
export const ORDER_LINKS_ON = false

export function toolLabel(id: string, fallback: string): string {
  return TOOL_LABELS[id] ?? fallback
}
