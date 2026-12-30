'use client'

import { useEffect, useRef, useState } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import { withFallbacks } from '@/lib/site-photos'
import { createClient } from '@/lib/supabase/client'
import { BackgroundVideo } from '@/components/shared/background-video'
import { mergeHeroVideo, videoSource, focusStyle, defaultFocus, type ScreenVideo, type Focus } from '@/lib/site-config'

function useSystemVideo() {
  const [v, setV] = useState<ScreenVideo | null | undefined>(undefined)
  useEffect(() => {
    createClient().from('site_settings').select('value').eq('key', 'hero_video').maybeSingle().then(({ data }) => {
      setV(data?.value ? mergeHeroVideo(data.value as never).system : null)
    }, () => setV(null))
  }, [])
  return v
}

/** Vídeo de fundo da tela inteira (login). Fica atrás do conteúdo. */
export function SystemVideoBackdrop() {
  const v = useSystemVideo()
  if (!videoSource(v)) return null
  return <div className="absolute inset-0 z-0"><BackgroundVideo v={v} /></div>
}

/** Faixa de boas-vindas com o vídeo escolhido, nas telas iniciais do painel e do portal do aluno. */
export function SystemVideoBanner({ title, subtitle, fallback }: { title: string; subtitle?: string; fallback?: React.ReactNode }) {
  const v = useSystemVideo()
  if (v === undefined) return null
  // sem vídeo escolhido, mostra o `fallback` (o cumprimento fica em um lugar só)
  if (!videoSource(v)) return <>{fallback}</>
  return (
    <div className="relative rounded-2xl overflow-hidden h-40 sm:h-56 mb-6 border border-[var(--gray-dark)] bg-black">
      <BackgroundVideo v={v} />
      <div className="relative z-10 h-full flex flex-col justify-end p-5 sm:p-8">
        <p className="text-xs uppercase tracking-[0.3em] text-[var(--gold)]">CONQUER FIT</p>
        <h2 className="text-2xl sm:text-4xl font-extrabold font-[family-name:var(--font-heading)] uppercase leading-tight">{title}</h2>
        {subtitle && <p className="text-sm text-white/80 mt-1">{subtitle}</p>}
      </div>
    </div>
  )
}

/** Painel lateral da tela de login: vídeo (com botão de som) ou, se não houver vídeo, a foto principal do Jorge. */
export function SystemSidePanel() {
  const v = useSystemVideo()
  const [ready, setReady] = useState(false)
  const [photo, setPhoto] = useState<{ src: string; focus: Focus }>({ src: withFallbacks(null).hero, focus: defaultFocus('hero') })
  const [sound, setSound] = useState(false)
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => { setReady(true) }, [])
  useEffect(() => {
    const sb = createClient()
    sb.from('site_settings').select('key, value').in('key', ['photos', 'photo_focus']).then(({ data }) => {
      const m = Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) as Record<string, unknown>
      const photos = withFallbacks(m.photos as Record<string, string> | undefined)
      const focus = ((m.photo_focus as Record<string, Focus> | undefined) ?? {}).hero ?? defaultFocus('hero')
      setPhoto({ src: photos.hero, focus })
    }, () => {})
  }, [])
  const s = videoSource(v)
  const canSound = !!s && (s.kind === 'file' || s.src.includes('youtube.com'))
  function toggle() {
    const next = !sound
    setSound(next)
    if (ref.current) { ref.current.muted = !next; if (next) ref.current.play().catch(() => {}) }
  }
  const fit = v?.fit === 'cover' ? 'cover' : 'contain'
  const pos = Math.min(100, Math.max(0, v?.pos ?? 20))
  const ytSrc = s && s.kind === 'iframe' ? (sound ? s.src.replace('mute=1', 'mute=0') : s.src) : ''
  return (
    <div className="relative hidden lg:block min-h-screen overflow-hidden bg-black">
      {s?.kind === 'file' && (
        <>
          {fit === 'contain' && <video src={s.src} autoPlay muted loop playsInline preload="auto" aria-hidden className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-80" />}
          <video ref={ref} src={s.src} autoPlay muted loop playsInline preload="auto" className={`absolute inset-0 w-full h-full ${fit === 'cover' ? 'object-cover' : 'object-contain'}`} style={fit === 'cover' ? { objectPosition: `50% ${pos}%` } : undefined} />
        </>
      )}
      {s?.kind === 'iframe' && ready && (
        <iframe key={ytSrc} src={ytSrc} title="" allow="autoplay; encrypted-media" tabIndex={-1} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 border-0 w-[max(100%,177.78vh)] h-[max(100%,56.25vw)] pointer-events-none" />
      )}
      {!s && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo.src} alt="Personal Trainer Jorge Hudson" className="absolute inset-0 w-full h-full object-cover" style={focusStyle(photo.focus)} />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/30 pointer-events-none" />
      <div className="absolute left-10 right-10 bottom-10 z-10 pointer-events-none">
        <p className="text-xs uppercase tracking-[0.3em] text-[var(--gold)] mb-3">CONQUER FIT</p>
        <p className="text-4xl xl:text-5xl font-extrabold font-[family-name:var(--font-heading)] uppercase leading-[1.05] text-white">Treine, meça e evolua com quem entende.</p>
        <p className="text-sm text-white/75 mt-3">Personal Trainer Jorge Hudson · Manaus, AM</p>
      </div>
      {canSound && (
        <button type="button" onClick={toggle} aria-label={sound ? 'Desligar som' : 'Ligar som'}
          className="absolute top-6 right-6 z-20 inline-flex items-center gap-2 rounded-full bg-black/55 backdrop-blur px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white border border-white/20 hover:bg-black/75 transition-colors">
          {sound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          {sound ? 'Som ligado' : 'Ligar som'}
        </button>
      )}
    </div>
  )
}
