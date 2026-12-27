export type Contact = { org_name: string; whatsapp: string; instagram: string; youtube: string; tiktok: string; email: string; address: string }
export type Theme = { accent: string; accent_light: string; ui: 'classic' | 'modern'; scheme: 'dark' | 'light' }
export type Features = { gallery: boolean; plans: boolean; whatsapp_float: boolean; floating_badges: boolean }
export type Mentoria = { enabled: boolean; platform: string; link: string; duration: string; price: string }
export type Focus = { x: number; y: number; zoom: number }
export type FocusMap = Record<string, Focus>

export const DEFAULT_CONTACT: Contact = { org_name: 'CONQUER FIT — Personal Training', whatsapp: '5592984587740', instagram: 'j0rgehudson', youtube: '', tiktok: '', email: '', address: 'Manaus - AM' }
export const DEFAULT_THEME: Theme = { accent: '#C6A45C', accent_light: '#E0C78F', ui: 'classic', scheme: 'dark' }
export const DEFAULT_FEATURES: Features = { gallery: true, plans: true, whatsapp_float: true, floating_badges: false }
export const DEFAULT_MENTORIA: Mentoria = { enabled: true, platform: 'google-meet', link: '', duration: '60', price: '' }
export const DEFAULT_FOCUS: Focus = { x: 50, y: 20, zoom: 1 }

export const THEME_PRESETS: { name: string; accent: string; accent_light: string }[] = [
  { name: 'Limão (estilo Everfit)', accent: '#C8F135', accent_light: '#E2FA82' },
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

/** Vídeo de fundo escolhido pelo administrador (site = página inicial pública; system = login e telas iniciais do sistema) */
export type ScreenVideo = { enabled: boolean; path: string; url: string; overlay: number; fit: 'contain' | 'cover'; pos: number; side: 'left' | 'center' | 'right' }
export type HeroVideo = { site: ScreenVideo; system: ScreenVideo }
export const DEFAULT_SCREEN_VIDEO: ScreenVideo = { enabled: false, path: '', url: '', overlay: 55, fit: 'contain', pos: 20, side: 'center' }
export const DEFAULT_HERO_VIDEO: HeroVideo = { site: DEFAULT_SCREEN_VIDEO, system: DEFAULT_SCREEN_VIDEO }

export function mergeHeroVideo(v: Partial<HeroVideo> | null | undefined): HeroVideo {
  return { site: { ...DEFAULT_SCREEN_VIDEO, ...(v?.site ?? {}) }, system: { ...DEFAULT_SCREEN_VIDEO, ...(v?.system ?? {}) } }
}

export type VideoSource = { kind: 'file' | 'iframe'; src: string }
/** Resolve o vídeo: arquivo enviado, MP4 direto, YouTube ou Vimeo (Instagram não funciona como fundo) */
export function videoSource(v: ScreenVideo | null | undefined): VideoSource | null {
  if (!v?.enabled) return null
  if (v.path) return { kind: 'file', src: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/site-videos/${v.path}` }
  const raw = v.url?.trim()
  if (!raw) return null
  try {
    const u = new URL(raw)
    const h = u.hostname.replace(/^www\.|^m\./, '')
    if (/\.(mp4|webm|mov)$/i.test(u.pathname)) return { kind: 'file', src: raw }
    let id: string | null | undefined = null
    if (h === 'youtu.be') id = u.pathname.slice(1)
    else if (h === 'youtube.com') id = u.searchParams.get('v') ?? u.pathname.match(/\/(?:shorts|embed|live)\/([\w-]+)/)?.[1]
    if (id) return { kind: 'iframe', src: `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${id}&modestbranding=1&playsinline=1&rel=0&showinfo=0` }
    if (h === 'vimeo.com') { const vid = u.pathname.match(/\/(\d+)/)?.[1]; if (vid) return { kind: 'iframe', src: `https://player.vimeo.com/video/${vid}?background=1&autoplay=1&loop=1&muted=1` } }
  } catch { /* link inválido */ }
  return null
}

/** Opções de cada foto/vídeo da página inicial (chave `photo_opts`):
 *  enabled: aparece ou não (o layout se ajusta sozinho); fit: "cover" preenche cortando, "contain" mostra inteira sobre fundo desfocado;
 *  kind: foto ou vídeo (arquivo enviado ou link). */
export type MediaOpt = { enabled: boolean; fit: 'cover' | 'contain'; kind: 'photo' | 'video'; vpath: string; vurl: string }
export type MediaOpts = Record<string, Partial<MediaOpt>>
export const DEFAULT_MEDIA_OPT: MediaOpt = { enabled: true, fit: 'cover', kind: 'photo', vpath: '', vurl: '' }
export const mediaOpt = (opts: MediaOpts | null | undefined, key: string): MediaOpt => ({ ...DEFAULT_MEDIA_OPT, ...(opts?.[key] ?? {}) })
/** Fonte do vídeo de uma foto trocada por vídeo (null se for foto ou sem vídeo válido) */
export function slotVideo(o: MediaOpt): VideoSource | null {
  if (o.kind !== 'video') return null
  return videoSource({ enabled: true, path: o.vpath, url: o.vurl, overlay: 0, fit: 'cover', pos: 0, side: 'center' })
}
