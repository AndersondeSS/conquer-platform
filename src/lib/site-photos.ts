export type PhotoSlotKey = 'hero' | 'perfil' | 'galeria1' | 'galeria2' | 'galeria3' | 'galeria4'

export const PHOTO_SLOTS: { key: PhotoSlotKey; label: string; hint: string; fallback: string; alt: string; where: string }[] = [
  { key: 'hero', label: 'Foto principal (topo do site)', hint: 'Horizontal ou vertical, com o Jorge em destaque', fallback: '/images/foto-hero.jpg', alt: 'Jorge Hudson — Personal Trainer CONQUER', where: 'Topo da página inicial (grande)' },
  { key: 'perfil', label: 'Foto da seção Sobre', hint: 'Quadrada funciona melhor', fallback: '/images/foto-perfil.jpg', alt: 'Jorge Hudson — Personal Trainer', where: 'Topo da página inicial e seção Sobre' },
  { key: 'galeria1', label: 'Galeria 1', hint: 'Vertical (3:4)', fallback: '/images/foto-hero.jpg', alt: 'Jorge Hudson — treino', where: 'Topo da página inicial e Resultados' },
  { key: 'galeria2', label: 'Galeria 2', hint: 'Vertical (3:4)', fallback: '/images/foto-ironberg.jpg', alt: 'Jorge Hudson — treino', where: 'Seção Resultados' },
  { key: 'galeria3', label: 'Galeria 3', hint: 'Vertical (3:4)', fallback: '/images/foto-suplemento.jpg', alt: 'Jorge Hudson — suplementação', where: 'Seção Resultados' },
  { key: 'galeria4', label: 'Galeria 4', hint: 'Vertical (3:4)', fallback: '/images/foto-pao.jpg', alt: 'Jorge Hudson — nutrição e lifestyle', where: 'Seção Resultados' },
]

export type SitePhotos = Record<PhotoSlotKey, string>

export function withFallbacks(saved: Partial<Record<PhotoSlotKey, string>> | null | undefined): SitePhotos {
  const out = {} as SitePhotos
  for (const s of PHOTO_SLOTS) out[s.key] = saved?.[s.key] || s.fallback
  return out
}
