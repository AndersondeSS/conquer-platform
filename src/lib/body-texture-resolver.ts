/** Resolve e carrega as texturas holográficas do corpo (public/textures/body-male.jpg e body-female.jpg). */
import * as THREE from 'three'
import type { Sex } from '@/lib/segment-mapper'

export const BODY_TEXTURE_URL: Record<Sex, string> = { male: '/textures/body-male.jpg', female: '/textures/body-female.jpg' }
export const resolveBodyTexture = (sex: Sex) => BODY_TEXTURE_URL[sex]

export type BodyTextures = { map: THREE.Texture; disp: THREE.Texture; dispose: () => void }

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('textura não encontrada: ' + url)); i.src = url })
}

/** Carrega a foto e gera o mapa de volume: silhueta desfocada (corpo "redondo"), sem perder a malha da textura. */
export async function loadBodyTextures(sex: Sex): Promise<BodyTextures> {
  const img = await loadImage(resolveBodyTexture(sex))
  const map = new THREE.Texture(img)
  map.anisotropy = 4; map.needsUpdate = true
  const S = 256
  const c = document.createElement('canvas'); c.width = S; c.height = S
  const x = c.getContext('2d')!
  x.filter = 'blur(5px) brightness(3.2) contrast(1.6)'
  x.drawImage(img, 0, 0, S, S)
  const disp = new THREE.CanvasTexture(c)
  disp.colorSpace = THREE.NoColorSpace
  return { map, disp, dispose: () => { map.dispose(); disp.dispose() } }
}
