/** Mapeamento da análise segmentar do InBody: sexo, segmentos, faixas, cores e variação. */
import type { Assessment, Seg, SegVal } from '@/lib/inbody'

export type Sex = 'female' | 'male'
export type Kind = 'lean' | 'fat'
export type Status = 'abaixo' | 'normal' | 'acima'

/** 'F' / 'Feminino' / 'female' -> 'female';  'M' / 'Masculino' / 'male' -> 'male' */
export function normalizeSex(v: string | null | undefined): Sex | null {
  const s = (v ?? '').toString().trim().toLowerCase()
  if (!s) return null
  if (['f', 'fem', 'feminino', 'female', 'mulher', 'woman'].includes(s)) return 'female'
  if (['m', 'masc', 'masculino', 'male', 'homem', 'man'].includes(s)) return 'male'
  return null
}

/** Cadastro do aluno primeiro; se faltar, o sexo impresso no laudo. */
export function resolveSex(studentGender: string | null | undefined, a: Assessment | null | undefined): { sex: Sex | null; from: 'cadastro' | 'laudo' | null } {
  const c = normalizeSex(studentGender)
  if (c) return { sex: c, from: 'cadastro' }
  const l = normalizeSex(a?.inbody?.sex)
  return l ? { sex: l, from: 'laudo' } : { sex: null, from: null }
}

export const SEG_ORDER: Seg[] = ['bd', 'be', 'tr', 'pd', 'pe']
export const SEG_LABEL: Record<Seg, string> = { bd: 'Braço Direito', be: 'Braço Esquerdo', tr: 'Tronco', pd: 'Perna Direita', pe: 'Perna Esquerda' }
export const SEG_GROUP: Record<Seg, 'Braços' | 'Tronco' | 'Pernas'> = { bd: 'Braços', be: 'Braços', tr: 'Tronco', pd: 'Pernas', pe: 'Pernas' }

/** Faixas do InBody para o % do segmento: massa magra 90–110%, gordura 80–160%. */
const BANDS: Record<Kind, [number, number]> = { lean: [90, 110], fat: [80, 160] }
export function statusFor(kind: Kind, pct: number | null | undefined): Status | null {
  if (pct == null) return null
  const [lo, hi] = BANDS[kind]
  return pct < lo ? 'abaixo' : pct > hi ? 'acima' : 'normal'
}

export const STATUS_LABEL: Record<Status, string> = { abaixo: 'Abaixo', normal: 'Normal', acima: 'Acima' }
export const STATUS_COLOR: Record<Status, string> = { abaixo: '#4da3ff', normal: '#8ee05a', acima: '#ff9f43' }
export const NEUTRAL_COLOR = '#38d6ff'
export const colorFor = (s: Status | null) => (s ? STATUS_COLOR[s] : NEUTRAL_COLOR)

export type SegData = { kg: number | null; pct: number | null; status: Status | null }
export type SegMap = Record<Seg, SegData>

export function buildSegments(a: Assessment | null | undefined, kind: Kind): SegMap {
  const src = (kind === 'lean' ? a?.inbody?.seg_lean : a?.inbody?.seg_fat) as Partial<Record<Seg, SegVal>> | undefined
  const out = {} as SegMap
  SEG_ORDER.forEach((k) => { const v = src?.[k]; out[k] = { kg: v?.kg ?? null, pct: v?.pct ?? null, status: statusFor(kind, v?.pct) } })
  return out
}
export const hasSegData = (m: SegMap) => SEG_ORDER.some((k) => m[k].kg != null)
export const segTotal = (m: SegMap) => { const v = SEG_ORDER.map((k) => m[k].kg).filter((x): x is number => x != null); return v.length ? v.reduce((s, x) => s + x, 0) : null }

export type Delta = { kg: number | null; pct: number | null }
export function deltaOf(cur: SegData, prev: SegData | undefined | null): Delta | null {
  if (!prev) return null
  const kg = cur.kg != null && prev.kg != null ? cur.kg - prev.kg : null
  const pct = cur.pct != null && prev.pct != null ? cur.pct - prev.pct : null
  return kg == null && pct == null ? null : { kg, pct }
}
/** verde se melhorou: massa magra subindo, gordura descendo */
export function deltaGood(kind: Kind, d: Delta): boolean | null {
  const x = d.kg ?? d.pct
  if (x == null || Math.abs(x) < 1e-9) return null
  return kind === 'lean' ? x > 0 : x < 0
}
export const GOOD_COLOR = '#8ee05a'
export const BAD_COLOR = '#ff6b6b'
