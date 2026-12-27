'use client'

import { useEffect, useState } from 'react'
import { Dumbbell } from 'lucide-react'
import { mediaSrc, ROLE_LABEL, type ExMedia } from '@/lib/exercise-media'

export const NO_MEDIA_TEXT = 'Demonstração visual em preparação.'

/** Miniatura do cartão: mostra a mídia principal ou uma imagem neutra (nunca outro exercício) */
export function ExerciseThumb({ media, name, className = '' }: { media: ExMedia | null; name: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-lg bg-[var(--black)] border border-[var(--gray-dark)] ${className}`}>
      {media
        ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={mediaSrc(media)} alt={`Demonstração de ${name}`} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-contain" />
        : <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-[var(--gray-text)]/60 px-2 text-center"><Dumbbell className="w-5 h-5" /><span className="text-[9px] leading-tight">{NO_MEDIA_TEXT}</span></div>}
    </div>
  )
}

/** Galeria da ficha: início e fim do movimento, com troca por toque e animação suave opcional */
export function ExerciseGallery({ items, name, showStatus = false }: { items: ExMedia[]; name: string; showStatus?: boolean }) {
  const [i, setI] = useState(0)
  useEffect(() => { setI(0) }, [items.length, name])
  if (!items.length) return <div className="aspect-[4/3] rounded-xl bg-[var(--black)] border border-[var(--gray-dark)] flex flex-col items-center justify-center gap-2 text-[var(--gray-text)]"><Dumbbell className="w-8 h-8 opacity-50" /><p className="text-sm">{NO_MEDIA_TEXT}</p></div>
  const cur = items[Math.min(i, items.length - 1)]
  const src = mediaSrc(cur)
  return (
    <div className="space-y-2">
      <div className="relative aspect-[4/3] rounded-xl bg-[var(--black)] border border-[var(--gray-dark)] overflow-hidden">
        {cur.media_type === 'video'
          ? <video src={src} controls playsInline preload="metadata" className="absolute inset-0 w-full h-full object-contain" />
          : /* eslint-disable-next-line @next/next/no-img-element */ <img src={src} alt={`${ROLE_LABEL[cur.role]} — ${name}`} className="absolute inset-0 w-full h-full object-contain" />}
        <div className="absolute top-2 left-2 flex gap-1.5">
          {cur.is_temporary && <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/70 text-[var(--gold)] border border-[var(--gold)]/40">Ilustração provisória</span>}
          {showStatus && cur.review_status !== 'approved' && <span className="px-2 py-0.5 rounded-full text-[10px] bg-black/70 text-yellow-300 border border-yellow-300/40">Aguardando aprovação</span>}
        </div>
      </div>
      {items.length > 1 && (
        <div className="flex gap-2">
          {items.map((m, k) => (
            <button key={m.id} type="button" onClick={() => setI(k)} className={`flex-1 py-1.5 rounded-lg text-xs border transition-colors ${k === i ? 'border-[var(--gold)] text-[var(--gold)] bg-[var(--gold)]/10' : 'border-[var(--gray-dark)] text-[var(--gray-text)] hover:text-[var(--white)]'}`}>{ROLE_LABEL[m.role]}</button>
          ))}
        </div>
      )}
      {cur.is_temporary && <p className="text-[11px] text-[var(--gray-text)]">Ilustração de apoio. A demonstração oficial da CONQUER será gravada em breve. Em caso de dúvida na execução, fale com o seu treinador.</p>}
    </div>
  )
}
