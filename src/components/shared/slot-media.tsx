import Image from 'next/image'
import { VideoComSom } from '@/components/shared/video-com-som'
import { focusStyle, slotVideo, type Focus, type MediaOpt } from '@/lib/site-config'

/** Foto ou vídeo que preenche o elemento pai (precisa ser `relative` com `overflow-hidden`).
 *  fit "cover": preenche cortando (usa o enquadramento); fit "contain": mostra inteiro sobre uma cópia desfocada, sem cortar ninguém. */
export function SlotMedia({ src, alt, opt, focus, sizes, priority, sound }: { src: string; alt: string; opt: MediaOpt; focus?: Focus; sizes: string; priority?: boolean; sound?: boolean }) {
  const v = slotVideo(opt)
  const contain = opt.fit === 'contain'
  if (v?.kind === 'file' && sound) return <VideoComSom src={v.src} alt={alt} fit={opt.fit} />
  if (v?.kind === 'file') {
    return contain ? (
      <>
        <video src={v.src} autoPlay muted loop playsInline preload="metadata" aria-hidden className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl" />
        <video src={v.src} autoPlay muted loop playsInline preload="metadata" aria-label={alt} className="absolute inset-0 w-full h-full object-contain" />
      </>
    ) : <video src={v.src} autoPlay muted loop playsInline preload="metadata" aria-label={alt} className="absolute inset-0 w-full h-full object-cover" />
  }
  if (v?.kind === 'iframe' && sound) {
    const src = v.src.replace('controls=0', 'controls=1').replace('background=1&', '')
    return <iframe src={src} title={alt} allow="autoplay; encrypted-media; fullscreen" allowFullScreen className="absolute inset-0 w-full h-full border-0 bg-black" />
  }
  if (v?.kind === 'iframe') {
    return <iframe src={v.src} title={alt} allow="autoplay; encrypted-media" tabIndex={-1} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-full aspect-video min-w-full border-0 pointer-events-none" />
  }
  return contain ? (
    <>
      <Image src={src} alt="" aria-hidden fill sizes={sizes} className="object-cover scale-110 blur-2xl opacity-80" />
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-contain" />
    </>
  ) : <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" style={focusStyle(focus)} />
}
