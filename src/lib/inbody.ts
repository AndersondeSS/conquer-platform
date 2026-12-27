export const SEGS = [
  ['bd', 'Braço direito'], ['be', 'Braço esquerdo'], ['tr', 'Tronco'], ['pd', 'Perna direita'], ['pe', 'Perna esquerda'],
] as const
export type Seg = (typeof SEGS)[number][0]

export type Assessment = {
  id: string; student_id: string; assessment_date: string
  weight: number | null; height: number | null; bmi: number | null; body_fat_pct: number | null
  fat_mass: number | null; lean_mass: number | null; muscle_mass: number | null
  measurements: Record<string, number> | null; notes: string | null
  source: string | null; inbody: InBodyData | null; report_path: string | null
}
export type SegVal = { kg: number | null; pct: number | null }
export type InBodyData = {
  score?: number | null; tbw?: number | null; protein?: number | null; minerals?: number | null
  bmr?: number | null; whr?: number | null; visceral?: number | null; obesity_degree?: number | null
  ideal_weight?: number | null; weight_control?: number | null; fat_control?: number | null; muscle_control?: number | null
  ranges?: Record<string, [number | null, number | null]>
  seg_lean?: Partial<Record<Seg, SegVal>>; seg_fat?: Partial<Record<Seg, SegVal>>
  imp?: { f20?: Partial<Record<Seg, number | null>>; f100?: Partial<Record<Seg, number | null>> }
  exam_id?: string | null; age?: number | null; sex?: string | null; exam_time?: string | null
}

/** good: 'up' = subir é bom, 'down' = descer é bom, null = neutro */
export type MetricDef = { key: string; label: string; unit: string; src: 'col' | 'inbody'; good: 'up' | 'down' | null; ranged?: boolean; dec?: number }

export const METRICS: MetricDef[] = [
  { key: 'weight', label: 'Peso', unit: 'kg', src: 'col', good: null, ranged: true, dec: 1 },
  { key: 'muscle_mass', label: 'Massa muscular esquelética', unit: 'kg', src: 'col', good: 'up', ranged: true, dec: 1 },
  { key: 'fat_mass', label: 'Massa de gordura', unit: 'kg', src: 'col', good: 'down', ranged: true, dec: 1 },
  { key: 'body_fat_pct', label: '% de gordura (PGC)', unit: '%', src: 'col', good: 'down', ranged: true, dec: 1 },
  { key: 'lean_mass', label: 'Massa livre de gordura', unit: 'kg', src: 'col', good: 'up', ranged: true, dec: 1 },
  { key: 'bmi', label: 'IMC', unit: 'kg/m²', src: 'col', good: 'down', ranged: true, dec: 1 },
  { key: 'tbw', label: 'Água corporal total', unit: 'L', src: 'inbody', good: null, ranged: true, dec: 1 },
  { key: 'protein', label: 'Proteína', unit: 'kg', src: 'inbody', good: 'up', ranged: true, dec: 1 },
  { key: 'minerals', label: 'Minerais', unit: 'kg', src: 'inbody', good: 'up', ranged: true, dec: 2 },
  { key: 'bmr', label: 'Taxa metabólica basal', unit: 'kcal', src: 'inbody', good: 'up', ranged: true, dec: 0 },
  { key: 'whr', label: 'Relação cintura-quadril', unit: '', src: 'inbody', good: 'down', ranged: true, dec: 2 },
  { key: 'visceral', label: 'Gordura visceral (nível)', unit: '', src: 'inbody', good: 'down', ranged: true, dec: 0 },
  { key: 'obesity_degree', label: 'Grau de obesidade', unit: '%', src: 'inbody', good: 'down', ranged: true, dec: 0 },
  { key: 'score', label: 'Pontuação InBody', unit: 'pts', src: 'inbody', good: 'up', dec: 0 },
  { key: 'ideal_weight', label: 'Peso ideal', unit: 'kg', src: 'inbody', good: null, dec: 1 },
  { key: 'weight_control', label: 'Controle de peso', unit: 'kg', src: 'inbody', good: null, dec: 1 },
  { key: 'fat_control', label: 'Controle de gordura', unit: 'kg', src: 'inbody', good: null, dec: 1 },
  { key: 'muscle_control', label: 'Controle muscular', unit: 'kg', src: 'inbody', good: null, dec: 1 },
]
export const metricDef = (k: string) => METRICS.find((m) => m.key === k)!

export function val(a: Assessment, key: string): number | null {
  const m = METRICS.find((x) => x.key === key)
  if (!m) return null
  const v = m.src === 'col' ? (a as unknown as Record<string, unknown>)[key] : (a.inbody as Record<string, unknown> | null)?.[key]
  return v == null || v === '' ? null : Number(v)
}
export function range(a: Assessment, key: string): [number | null, number | null] | null {
  return a.inbody?.ranges?.[key] ?? null
}
export function status(v: number | null, r: [number | null, number | null] | null): 'abaixo' | 'normal' | 'acima' | null {
  if (v == null || !r) return null
  if (r[0] != null && v < r[0]) return 'abaixo'
  if (r[1] != null && v > r[1]) return 'acima'
  return r[0] == null && r[1] == null ? null : 'normal'
}
export const STATUS_CLS = { abaixo: 'bg-blue-500/15 text-blue-400', normal: 'bg-green-500/15 text-green-400', acima: 'bg-orange-500/15 text-orange-400' } as const
export const fmt = (v: number | null | undefined, dec = 1) => (v == null ? '—' : v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec }))

/** Cor do delta: verde se melhorou, vermelho se piorou, cinza se neutro/igual */
export function deltaCls(m: MetricDef, d: number | null) {
  if (d == null || Math.abs(d) < 1e-9 || !m.good) return 'text-[var(--gray-text)]'
  return (m.good === 'up') === d > 0 ? 'text-green-400' : 'text-red-400'
}

// ---------- formulário (todos os campos como texto) ----------
export const FORM_SECTIONS: { title: string; keys: string[] }[] = [
  { title: 'Composição corporal', keys: ['tbw', 'protein', 'minerals', 'fat_mass', 'weight'] },
  { title: 'Músculo-gordura e obesidade', keys: ['muscle_mass', 'lean_mass', 'bmi', 'body_fat_pct'] },
  { title: 'Controle de peso', keys: ['ideal_weight', 'weight_control', 'fat_control', 'muscle_control'] },
  { title: 'Dados adicionais', keys: ['bmr', 'whr', 'visceral', 'obesity_degree', 'score'] },
]

export function num(s: string | undefined | null) {
  if (s == null) return null
  const t = String(s).trim().replace(',', '.')
  if (t === '') return null
  const n = Number(t)
  return isFinite(n) ? n : null
}
const s = (n: number | null | undefined) => (n == null ? '' : String(n).replace('.', ','))

/** Linha do banco -> campos do formulário */
export function toForm(a: Partial<Assessment> & { assessment_date?: string }): Record<string, string> {
  const f: Record<string, string> = { date: a.assessment_date ?? '', height: s(a.height), notes: a.notes ?? '' }
  const full = a as Assessment
  METRICS.forEach((m) => {
    f[m.key] = s(val(full, m.key))
    const r = range(full, m.key)
    f[m.key + '__min'] = s(r?.[0]); f[m.key + '__max'] = s(r?.[1])
  })
  const ib = a.inbody
  f.age = s(ib?.age); f.sex = ib?.sex ?? ''; f.exam_id = ib?.exam_id ?? ''
  SEGS.forEach(([k]) => {
    f[`sl_${k}_kg`] = s(ib?.seg_lean?.[k]?.kg); f[`sl_${k}_pct`] = s(ib?.seg_lean?.[k]?.pct)
    f[`sf_${k}_kg`] = s(ib?.seg_fat?.[k]?.kg); f[`sf_${k}_pct`] = s(ib?.seg_fat?.[k]?.pct)
    f[`z20_${k}`] = s(ib?.imp?.f20?.[k]); f[`z100_${k}`] = s(ib?.imp?.f100?.[k])
  })
  return f
}

/** Campos do formulário -> colunas + json (calcula o que faltar) */
export function fromForm(f: Record<string, string>) {
  const g = (k: string) => num(f[k])
  const weight = g('weight'), height = g('height')
  let bmi = g('bmi'), fat_mass = g('fat_mass')
  const pct = g('body_fat_pct')
  if (bmi == null && weight && height) bmi = Math.round((weight / Math.pow(height / 100, 2)) * 10) / 10
  if (fat_mass == null && weight && pct != null) fat_mass = Math.round(weight * pct) / 100
  let lean = g('lean_mass')
  if (lean == null && weight && fat_mass != null) lean = Math.round((weight - fat_mass) * 10) / 10

  const ranges: Record<string, [number | null, number | null]> = {}
  METRICS.forEach((m) => {
    const lo = g(m.key + '__min'), hi = g(m.key + '__max')
    if (lo != null || hi != null) ranges[m.key] = [lo, hi]
  })
  const seg = (p: string) => {
    const o: Partial<Record<Seg, SegVal>> = {}
    SEGS.forEach(([k]) => { const kg = g(`${p}_${k}_kg`), pc = g(`${p}_${k}_pct`); if (kg != null || pc != null) o[k] = { kg, pct: pc } })
    return o
  }
  const imp = (p: string) => {
    const o: Partial<Record<Seg, number | null>> = {}
    SEGS.forEach(([k]) => { const v = g(`${p}_${k}`); if (v != null) o[k] = v })
    return o
  }
  const inbody: InBodyData = {
    score: g('score'), tbw: g('tbw'), protein: g('protein'), minerals: g('minerals'), bmr: g('bmr'), whr: g('whr'), visceral: g('visceral'),
    obesity_degree: g('obesity_degree'), ideal_weight: g('ideal_weight'), weight_control: g('weight_control'), fat_control: g('fat_control'), muscle_control: g('muscle_control'),
    ranges, seg_lean: seg('sl'), seg_fat: seg('sf'), imp: { f20: imp('z20'), f100: imp('z100') },
    exam_id: f.exam_id?.trim() || null, age: g('age'), sex: f.sex || null,
  }
  return {
    columns: { assessment_date: f.date, weight, height, bmi, body_fat_pct: pct, fat_mass, lean_mass: lean, muscle_mass: g('muscle_mass'), notes: f.notes?.trim() || null },
    inbody,
  }
}

/** Campos que a IA deve devolver (usados no prompt da leitura automática) */
export function extractionKeys() {
  const keys = ['date', 'height', 'age', 'sex', 'exam_id']
  METRICS.forEach((m) => { keys.push(m.key); if (m.ranged) keys.push(m.key + '__min', m.key + '__max') })
  SEGS.forEach(([k]) => keys.push(`sl_${k}_kg`, `sl_${k}_pct`, `sf_${k}_kg`, `sf_${k}_pct`, `z20_${k}`, `z100_${k}`))
  return keys
}
