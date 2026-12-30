'use client'

import { useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'

/** Vídeo do destaque da página inicial. Começa mudo (os navegadores exigem isso para tocar sozinho);
 *  quem visita pode ligar o som e pausar. Preenche o elemento pai (`relative` + `overflow-hidden`). */
export function VideoComSom({ src, alt, fit }: { src: string; alt: string; fit: 'cover' | 'contain' }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [mudo, setMudo] = useState(true)
  const [tocando, setTocando] = useState(true)

  function som() {
    const v = ref.current
    if (!v) return
    v.muted = !v.muted
    setMudo(v.muted)
    if (!v.muted && v.paused) v.play().catch(() => {})
  }
  function pausa() {
    const v = ref.current
    if (!v) return
    if (v.paused) v.play().catch(() => {})
    else v.pause()
  }
  const btn = 'inline-flex items-center justify-center w-10 h-10 rounded-full bg-black/65 backdrop-blur text-white ring-1 ring-white/25 hover:bg-black/85 transition-colors'
  return (
    <>
      <video ref={ref} src={src} autoPlay muted loop playsInline preload="metadata" aria-label={alt} onPlay={() => setTocando(true)} onPause={() => setTocando(false)}
        className={`absolute inset-0 w-full h-full bg-black ${fit === 'contain' ? 'object-contain' : 'object-cover'}`} />
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3 bg-gradient-to-t from-black/70 to-transparent">
        <button type="button" onClick={som} aria-label={mudo ? 'Ligar o som' : 'Desligar o som'} className={mudo ? 'inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[var(--gold)] text-black text-xs font-bold uppercase tracking-wide shadow-lg animate-pulse' : btn}>
          {mudo ? <><VolumeX className="w-4 h-4" /> Ligar o som</> : <Volume2 className="w-4 h-4" />}
        </button>
        <button type="button" onClick={pausa} aria-label={tocando ? 'Pausar o vídeo' : 'Reproduzir o vídeo'} className={btn}>
          {tocando ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
      </div>
    </>
  )
}
