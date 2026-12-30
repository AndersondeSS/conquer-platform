import Image from 'next/image'
import { VideoComSom } from '@/components/shared/video-com-som'
import { focusStyle, slotVideo, type Focus, type MediaOpt } from '@/lib/site-config'

/** Foto ou vídeo que preenche o elemento pai (precisa ser `relative` com `overflow-hidden`).
 *  fit "cover": preenche cortando (usa o enquadramento); fit "contain": mostra inteiro sobre uma cópia desfocada, sem cortar ninguém. */
export function SlotMedia({ src, alt, opt, focus, sizes, priority }: { src: string; alt: string; opt: MediaOpt; focus?: Focus; sizes: string; priority?: boolean }) {
  const v = slotVideo(opt)
  const contain = opt.fit === 'contain'
  if (v?.kind === 'file') return <VideoComSom src={v.src} alt={alt} fit={opt.fit} />
  if (v?.kind === 'iframe') {
    // YouTube/Vimeo: sem tocar sozinho, com os controles do próprio player (play, pausa e som)
    const src = v.src.replace('autoplay=1', 'autoplay=0').replace('controls=0', 'controls=1').replace('background=1&', '').replace('loop=1&muted=1', 'loop=1')
    return <iframe src={src} title={alt} allow="encrypted-media; fullscreen" allowFullScreen className="absolute inset-0 w-full h-full border-0 bg-black" />
  }
  return contain ? (
    <>
      <Image src={src} alt="" aria-hidden fill sizes={sizes} className="object-cover scale-110 blur-2xl opacity-80" />
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-contain" />
    </>
  ) : <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" style={focusStyle(focus)} />
}
