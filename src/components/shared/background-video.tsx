import { videoSource, type ScreenVideo } from '@/lib/site-config'

const SIDE = { left: '0%', center: '50%', right: '100%' } as const

/** Vídeo de fundo (preenche o elemento pai, que deve ser `relative` com overflow hidden). Nada é exibido se estiver desligado.
 *  fit "contain": mostra o vídeo inteiro (ideal para vídeo vertical) sobre uma cópia desfocada que preenche as laterais.
 *  fit "cover": preenche a tela cortando as bordas; `pos` escolhe a altura do corte (0 = topo, 100 = base). */
export function BackgroundVideo({ v }: { v: ScreenVideo | null | undefined }) {
  const s = videoSource(v)
  if (!s || !v) return null
  const fit = v.fit === 'cover' ? 'cover' : 'contain'
  const pos = Math.min(100, Math.max(0, v.pos ?? 20))
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
      {s.kind === 'file' ? (
        fit === 'cover'
          ? <video src={s.src} autoPlay muted loop playsInline preload="auto" className="absolute inset-0 w-full h-full object-cover" style={{ objectPosition: `50% ${pos}%` }} />
          : <>
              <video src={s.src} autoPlay muted loop playsInline preload="auto" className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl" />
              <video src={s.src} autoPlay muted loop playsInline preload="auto" className="absolute inset-0 w-full h-full object-contain" style={{ objectPosition: `${SIDE[v.side] ?? '50%'} 50%` }} />
            </>
      ) : <iframe src={s.src} title="" allow="autoplay; encrypted-media" tabIndex={-1} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border-0 w-[max(100%,177.78vh)] h-[max(100%,56.25vw)]" />}
      <div className="absolute inset-0 bg-black" style={{ opacity: Math.min(90, Math.max(0, v.overlay ?? 55)) / 100 }} />
    </div>
  )
}
