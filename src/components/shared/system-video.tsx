'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BackgroundVideo } from '@/components/shared/background-video'
import { mergeHeroVideo, videoSource, type ScreenVideo } from '@/lib/site-config'

function useSystemVideo() {
  const [v, setV] = useState<ScreenVideo | null>(null)
  useEffect(() => {
    createClient().from('site_settings').select('value').eq('key', 'hero_video').maybeSingle().then(({ data }) => {
      setV(data?.value ? mergeHeroVideo(data.value as never).system : null)
    })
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
export function SystemVideoBanner({ title, subtitle }: { title: string; subtitle?: string }) {
  const v = useSystemVideo()
  if (!videoSource(v)) return null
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
