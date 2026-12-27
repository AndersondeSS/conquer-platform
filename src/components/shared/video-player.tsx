'use client'

import { Modal } from '@/components/ui/modal'
import { createClient } from '@/lib/supabase/client'
import { ExerciseGallery, NO_MEDIA_TEXT } from '@/components/shared/exercise-media'
import type { ExMedia } from '@/lib/exercise-media'

/** Converte um link (YouTube, Vimeo, Instagram) em endereço de incorporação; null = não incorporável */
export function embedUrl(url: string): string | null {
  try {
    const u = new URL(url)
    const h = u.hostname.replace(/^www\.|^m\./, '')
    if (h === 'youtu.be') return `https://www.youtube.com/embed/${u.pathname.slice(1)}?rel=0`
    if (h === 'youtube.com') {
      const id = u.searchParams.get('v') ?? u.pathname.match(/\/(?:shorts|embed|live)\/([\w-]+)/)?.[1]
      return id ? `https://www.youtube.com/embed/${id}?rel=0` : null
    }
    if (h === 'vimeo.com') { const id = u.pathname.match(/\/(\d+)/)?.[1]; return id ? `https://player.vimeo.com/video/${id}` : null }
    if (h === 'instagram.com') { const m = u.pathname.match(/\/(reel|reels|p|tv)\/([\w-]+)/); return m ? `https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/embed` : null }
  } catch { /* link inválido */ }
  return null
}

export function fileUrl(path: string | null | undefined) {
  return path ? createClient().storage.from('exercise-videos').getPublicUrl(path).data.publicUrl : null
}

export type VideoInfo = { name: string; url?: string | null; path?: string | null; instructions?: string | null; muscle_group?: string | null; media?: ExMedia[]; showStatus?: boolean }

export function VideoModal({ v, onClose }: { v: VideoInfo | null; onClose: () => void }) {
  const file = fileUrl(v?.path)
  const emb = !file && v?.url ? embedUrl(v.url) : null
  return (
    <Modal open={!!v} onClose={onClose} title={v?.name ?? ''} wide>
      {v && (<div className="space-y-4">
        {file ? <video src={file} controls playsInline preload="metadata" className="w-full max-h-[70vh] rounded-xl bg-black" />
          : emb ? <div className={emb.includes('instagram') ? 'mx-auto max-w-sm' : 'aspect-video'}><iframe src={emb} title={v.name} allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className={`w-full rounded-xl bg-black ${emb.includes('instagram') ? 'h-[560px]' : 'h-full'}`} /></div>
          : v.url ? <a href={v.url} target="_blank" rel="noreferrer" className="inline-block px-5 py-3 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold">Abrir vídeo em nova aba</a>
          : v.media?.length ? null : <p className="text-sm text-[var(--gray-text)]">{NO_MEDIA_TEXT}</p>}
        {v.media?.length ? <ExerciseGallery items={v.media} name={v.name} showStatus={v.showStatus} /> : null}
        {v.muscle_group && <p className="text-xs uppercase tracking-wider text-[var(--gold)]">{v.muscle_group}</p>}
        {v.instructions && <div><p className="text-sm font-semibold mb-1">Como executar</p><p className="text-sm text-[var(--gray-text)] whitespace-pre-line">{v.instructions}</p></div>}
      </div>)}
    </Modal>
  )
}
