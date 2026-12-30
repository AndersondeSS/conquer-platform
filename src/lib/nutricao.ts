/**
 * Metas de calorias, macronutrientes e água — cálculo automático.
 * Base: Mifflin-St Jeor (1990) para o gasto basal (ou o TMB medido no InBody), fator de atividade (FAO/OMS),
 * déficit/superávit percentual do gasto total, proteína 1,6–2,2 g/kg (posição da ISSN), gordura ≥ 0,6 g/kg e ~25% das kcal,
 * água ~35 mL/kg (EFSA/IOM como referência de adequação). São ESTIMATIVAS de metas — não é prescrição de cardápio.
 */
export type Goal = 'lose' | 'maintain' | 'gain'
export type Activity = 'sedentary' | 'light' | 'moderate' | 'high' | 'athlete'
export type Pace = 'gentle' | 'moderate' | 'fast'
export type Sex = 'male' | 'female'

export const GOALS: Record<Goal, string> = { lose: 'Emagrecer', maintain: 'Manter o peso', gain: 'Ganhar massa' }
export const ACTIVITY: Record<Activity, { label: string; factor: number; hint: string }> = {
  sedentary: { label: 'Sedentário', factor: 1.2, hint: 'Pouco ou nenhum exercício' },
  light: { label: 'Leve', factor: 1.375, hint: 'Treina 1–3 dias por semana' },
  moderate: { label: 'Moderado', factor: 1.55, hint: 'Treina 3–5 dias por semana' },
  high: { label: 'Alto', factor: 1.725, hint: 'Treina 6–7 dias ou trabalho físico' },
  athlete: { label: 'Muito alto', factor: 1.9, hint: 'Treino intenso 2x ao dia / atleta' },
}
export const PACES: Record<Pace, string> = { gentle: 'Suave', moderate: 'Moderado', fast: 'Acelerado' }
const PCT: Record<Goal, Record<Pace, number>> = {
  lose: { gentle: -0.1, moderate: -0.15, fast: -0.2 },
  maintain: { gentle: 0, moderate: 0, fast: 0 },
  gain: { gentle: 0.05, moderate: 0.1, fast: 0.15 },
}
const PROTEIN_G_KG: Record<Goal, number> = { lose: 2.0, maintain: 1.6, gain: 1.8 }

export type NutriInput = {
  weightKg: number | null; heightCm: number | null; age: number | null; sex: Sex | null
  bmr: number | null // TMB medido (InBody), opcional
  goal: Goal; activity: Activity; pace: Pace
  healthFlag: boolean // condição de saúde / gestação / medicação → só nutricionista
}
export type NutriResult =
  | { ok: false; reasons: string[] }
  | {
      ok: true; bmi: number; bmr: number; bmrSource: 'inbody' | 'mifflin'; tdee: number; kcal: number
      protein: number; carbs: number; fat: number; water: number; waterTraining: number
      weeklyKg: number; refWeight: number; floorApplied: boolean; warnings: string[]
    }

const r10 = (n: number) => Math.round(n / 10) * 10
const r50 = (n: number) => Math.round(n / 50) * 50

export function mifflin(w: number, h: number, age: number, sex: Sex) {
  return 10 * w + 6.25 * h - 5 * age + (sex === 'male' ? 5 : -161)
}

export function calcNutri(i: NutriInput): NutriResult {
  const reasons: string[] = []
  if (i.healthFlag) reasons.push('Há condição de saúde, gestação/amamentação ou uso de medicação marcada: o plano deve ser feito por nutricionista (e médico, se for o caso).')
  if (!i.weightKg || i.weightKg < 25) reasons.push('Informe o peso.')
  if (!i.heightCm || i.heightCm < 100) reasons.push('Informe a altura.')
  if (i.age == null) reasons.push('Informe a idade.')
  else if (i.age < 18) reasons.push('Menores de 18 anos não recebem metas automáticas — encaminhar para nutricionista.')
  if (!i.sex) reasons.push('Informe o sexo (usado na equação de gasto basal).')
  if (reasons.length || !i.weightKg || !i.heightCm || i.age == null || !i.sex) return { ok: false, reasons }

  const w = i.weightKg, h = i.heightCm, bmi = w / (h / 100) ** 2
  const warnings: string[] = []
  if (bmi < 18.5 && i.goal === 'lose') return { ok: false, reasons: ['IMC abaixo de 18,5: não é indicado plano de emagrecimento. Avaliar com nutricionista/médico.'] }
  if (bmi < 18.5) warnings.push('IMC abaixo de 18,5 (baixo peso): acompanhar com nutricionista.')
  if (bmi >= 40) warnings.push('IMC ≥ 40: recomendar acompanhamento médico e nutricional em paralelo.')
  if (i.age >= 65) warnings.push('Idade ≥ 65: validar o plano com nutricionista (necessidades de proteína e hidratação diferem).')

  const useMeasured = i.bmr != null && i.bmr >= 800 && i.bmr <= 4000
  const bmr = useMeasured ? Math.round(i.bmr as number) : Math.round(mifflin(w, h, i.age, i.sex))
  const tdee = Math.round(bmr * ACTIVITY[i.activity].factor)

  let kcal = tdee * (1 + PCT[i.goal][i.pace])
  let floorApplied = false
  if (i.goal === 'lose') {
    const floor = Math.max(i.sex === 'male' ? 1500 : 1200, bmr)
    if (kcal < floor) { kcal = floor; floorApplied = true; warnings.push('Meta ajustada para o piso de segurança (não fica abaixo do gasto basal nem de 1.200/1.500 kcal). O ritmo de perda será menor que o escolhido.') }
  }
  kcal = r10(kcal)
  const weeklyKg = Math.round(((kcal - tdee) * 7 / 7700) * 100) / 100
  if (Math.abs(weeklyKg) > w * 0.01) warnings.push('Ritmo acima de 1% do peso por semana: reduzir o ritmo.')

  // peso de referência para macros: em obesidade usa peso ajustado (evita proteína inflada)
  const ideal = 25 * (h / 100) ** 2
  const refWeight = bmi >= 30 ? ideal + 0.25 * (w - ideal) : w
  let protein = Math.round(PROTEIN_G_KG[i.goal] * refWeight)
  const fat = Math.round(Math.max(0.6 * refWeight, (kcal * 0.25) / 9))
  let carbs = Math.round((kcal - protein * 4 - fat * 9) / 4)
  if (carbs < 0) { protein = Math.round(1.6 * refWeight); carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)) }
  if (carbs < 2.5 * refWeight && i.goal !== 'lose') warnings.push('Carboidrato baixo para quem treina: revisar a meta.')

  const water = Math.min(4500, Math.max(1800, r50(35 * w)))
  return { ok: true, bmi: Math.round(bmi * 10) / 10, bmr, bmrSource: useMeasured ? 'inbody' : 'mifflin', tdee, kcal, protein, carbs, fat, water, waterTraining: water + 500, weeklyKg, refWeight: Math.round(refWeight * 10) / 10, floorApplied, warnings }
}
