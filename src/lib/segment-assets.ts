/** Imagens-base do comparativo segmentar: public/models/textures/{male|female}-{lean|fat}.jpg */
import * as THREE from 'three'
import type { Kind, Sex } from '@/lib/segment-mapper'

export const segmentAssetUrl = (sex: Sex, kind: Kind) => `/models/textures/${sex}-${kind}.jpg`
export const segmentAssetPair = (sex: Sex) => ({ lean: segmentAssetUrl(sex, 'lean'), fat: segmentAssetUrl(sex, 'fat') })

export type SegmentTexture = { map: THREE.Texture; disp: THREE.Texture; dispose: () => void }

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('imagem não encontrada: ' + url)); i.src = url })
}

/** Carrega a imagem e gera o mapa de volume (silhueta desfocada) sem alterar a malha/cores da imagem. */
export async function loadSegmentTexture(sex: Sex, kind: Kind): Promise<SegmentTexture> {
  const img = await loadImage(segmentAssetUrl(sex, kind))
  const map = new THREE.Texture(img)
  map.anisotropy = 4; map.needsUpdate = true
  const S = 256, c = document.createElement('canvas'); c.width = S; c.height = S
  const x = c.getContext('2d')!
  x.filter = 'blur(5px) brightness(3.2) contrast(1.6)'; x.drawImage(img, 0, 0, S, S)
  const disp = new THREE.CanvasTexture(c)
  return { map, disp, dispose: () => { map.dispose(); disp.dispose() } }
}
