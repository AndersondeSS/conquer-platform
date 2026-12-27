import { videoSource, type ScreenVideo } from '@/lib/site-config'

/** Vídeo de fundo (preenche o elemento pai, que deve ser `relative` com overflow hidden). Nada é exibido se estiver desligado. */
export function BackgroundVideo({ v }: { v: ScreenVideo | null | undefined }) {
  const s = videoSource(v)
  if (!s || !v) return null
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      {s.kind === 'file'
        ? <video src={s.src} autoPlay muted loop playsInline preload="auto" className="absolute inset-0 w-full h-full object-cover" />
        : <iframe src={s.src} title="" allow="autoplay; encrypted-media" tabIndex={-1} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border-0 w-[max(100%,177.78vh)] h-[max(100%,56.25vw)]" />}
      <div className="absolute inset-0 bg-black" style={{ opacity: Math.min(90, Math.max(0, v.overlay ?? 55)) / 100 }} />
    </div>
  )
}
