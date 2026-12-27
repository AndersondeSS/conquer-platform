export type Contact = { org_name: string; whatsapp: string; instagram: string; youtube: string; tiktok: string; email: string; address: string }
export type Theme = { accent: string; accent_light: string }
export type Features = { gallery: boolean; plans: boolean; whatsapp_float: boolean }
export type Mentoria = { enabled: boolean; platform: string; link: string; duration: string; price: string }
export type Focus = { x: number; y: number; zoom: number }
export type FocusMap = Record<string, Focus>

export const DEFAULT_CONTACT: Contact = { org_name: 'CONQUER — Personal Training', whatsapp: '5592984587740', instagram: 'j0rgehudson', youtube: '', tiktok: '', email: '', address: 'Manaus - AM' }
export const DEFAULT_THEME: Theme = { accent: '#C6A45C', accent_light: '#E0C78F' }
export const DEFAULT_FEATURES: Features = { gallery: true, plans: true, whatsapp_float: true }
export const DEFAULT_MENTORIA: Mentoria = { enabled: true, platform: 'google-meet', link: '', duration: '60', price: '' }
export const DEFAULT_FOCUS: Focus = { x: 50, y: 20, zoom: 1 }

export const THEME_PRESETS: { name: string; accent: string; accent_light: string }[] = [
  { name: 'Dourado (padrão)', accent: '#C6A45C', accent_light: '#E0C78F' },
  { name: 'Vermelho', accent: '#D43F3F', accent_light: '#F08080' },
  { name: 'Azul', accent: '#2F80ED', accent_light: '#7FB2F5' },
  { name: 'Verde', accent: '#27AE60', accent_light: '#7DDCA3' },
  { name: 'Laranja', accent: '#F2994A', accent_light: '#F8C690' },
  { name: 'Roxo', accent: '#9B51E0', accent_light: '#C79CF0' },
]

/** Só dígitos, com DDI 55 */
export function waDigits(phone: string | null | undefined) {
  const d = (phone ?? '').replace(/\D/g, '')
  if (!d) return ''
  return d.startsWith('55') && d.length >= 12 ? d : '55' + d
}
export function waLink(phone: string | null | undefined, text?: string) {
  const d = waDigits(phone)
  return d ? `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ''}` : '#'
}
export function waPretty(phone: string | null | undefined) {
  const d = waDigits(phone).replace(/^55/, '')
  if (d.length === 11) return `+55 ${d.slice(0, 2)} ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `+55 ${d.slice(0, 2)} ${d.slice(2, 6)}-${d.slice(6)}`
  return phone ?? ''
}
export function handle(s: string | null | undefined) {
  return (s ?? '').trim().replace(/^https?:\/\/(www\.)?(instagram\.com|tiktok\.com)\/?@?/i, '').replace(/^@/, '').replace(/\/$/, '')
}
export const igUrl = (s: string) => `https://www.instagram.com/${handle(s)}/`
export const ttUrl = (s: string) => `https://www.tiktok.com/@${handle(s)}`
export const ytUrl = (s: string) => (/^https?:\/\//i.test(s) ? s : `https://${s.replace(/^\/+/, '')}`)

export function focusStyle(f?: Focus): React.CSSProperties {
  const v = f ?? DEFAULT_FOCUS
  return { objectPosition: `${v.x}% ${v.y}%`, transform: v.zoom && v.zoom !== 1 ? `scale(${v.zoom})` : undefined, transformOrigin: `${v.x}% ${v.y}%` }
}

/** Enquadramento padrão por foto (as 3 primeiras da galeria vêm com faixa no topo; o zoom ancorado na base corta essa faixa) */
export function defaultFocus(slot: string): Focus {
  if (slot === 'hero') return { x: 50, y: 15, zoom: 1 }
  if (slot === 'perfil') return { x: 50, y: 30, zoom: 1 }
  if (['galeria1', 'galeria2', 'galeria3'].includes(slot)) return { x: 50, y: 100, zoom: 1.22 }
  return { x: 50, y: 25, zoom: 1 }
}
