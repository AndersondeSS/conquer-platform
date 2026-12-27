/** Imagens estáticas do comparativo segmentar: public/models/textures/{male|female}-{lean|fat}.(png|webp|jpg) */
import type { Kind, Sex } from '@/lib/segment-mapper'

/** ordem de preferência: PNG/WebP sem perda primeiro, JPG como reserva */
export const SEGMENT_EXTS = ['png', 'webp', 'jpg'] as const
export const segmentAssetUrls = (sex: Sex, kind: Kind) => SEGMENT_EXTS.map((e) => `/models/textures/${sex}-${kind}.${e}`)
export const segmentAssetPair = (sex: Sex) => ({ lean: segmentAssetUrls(sex, 'lean'), fat: segmentAssetUrls(sex, 'fat') })
