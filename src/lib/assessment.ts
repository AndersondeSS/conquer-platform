export const MEASURES = [
  ['peito', 'Peito'], ['cintura', 'Cintura'], ['abdomen', 'Abdômen'], ['quadril', 'Quadril'],
  ['braco_d', 'Braço D'], ['braco_e', 'Braço E'], ['coxa_d', 'Coxa D'], ['coxa_e', 'Coxa E'], ['panturrilha', 'Panturrilha'],
] as const

export function num(s: string) { const n = Number(String(s).replace(',', '.')); return s.trim() !== '' && isFinite(n) ? n : null }

export function calc(weight: number | null, heightCm: number | null, fatPct: number | null) {
  const bmi = weight && heightCm ? Math.round((weight / Math.pow(heightCm / 100, 2)) * 10) / 10 : null
  const fat = weight && fatPct != null ? Math.round(weight * fatPct) / 100 : null
  const lean = weight && fat != null ? Math.round((weight - fat) * 10) / 10 : null
  return { bmi, fat_mass: fat, lean_mass: lean }
}
