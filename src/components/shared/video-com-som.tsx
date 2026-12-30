'use client'

import { useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'

/** Vídeo da página inicial. Começa PAUSADO, mostrando o primeiro quadro, com um botão de reproduzir.
 *  Quem visita toca em reproduzir (o som já vem ligado, pois foi um toque da pessoa) e pode pausar ou silenciar.
 *  Preenche o elemento pai (`relative` + `overflow-hidden`). */
export function VideoComSom({ src, alt, fit }: { src: string; alt: string; fit: 'cover' | 'contain' }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [iniciou, setIniciou] = useState(false)
  const [mudo, setMudo] = useState(false)
  const [tocando, setTocando] = useState(false)

  function tocar() {
    const v = ref.current
    if (!v) return
    if (!iniciou) { setIniciou(true); v.muted = false; setMudo(false) }
    if (v.paused) v.play().catch(() => { v.muted = true; setMudo(true); v.play().catch(() => {}) })
    else v.pause()
  }
  function som() {
    const v = ref.current
    if (!v) return
    v.muted = !v.muted
    setMudo(v.muted)
  }
  const btn = 'inline-flex items-center justify-center w-9 h-9 rounded-full bg-black/65 backdrop-blur text-white ring-1 ring-white/25 hover:bg-black/85 transition-colors'
  return (
    <>
      <video ref={ref} src={`${src}#t=0.1`} loop playsInline preload="metadata" aria-label={alt} onPlay={() => setTocando(true)} onPause={() => setTocando(false)}
        className={`absolute inset-0 w-full h-full bg-black ${fit === 'contain' ? 'object-contain' : 'object-cover'}`} />
      {!tocando && (
        <button type="button" onClick={tocar} aria-label={iniciou ? 'Continuar o vídeo' : 'Reproduzir o vídeo'} className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/35 transition-colors">
          <span className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[var(--gold)] text-black shadow-xl"><Play className="w-7 h-7 ml-0.5" fill="currentColor" /></span>
        </button>
      )}
      {tocando && (
        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3 bg-gradient-to-t from-black/70 to-transparent">
          <button type="button" onClick={som} aria-label={mudo ? 'Ligar o som' : 'Desligar o som'} className={btn}>{mudo ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}</button>
          <button type="button" onClick={tocar} aria-label="Pausar o vídeo" className={btn}><Pause className="w-4 h-4" /></button>
        </div>
      )}
    </>
  )
}
