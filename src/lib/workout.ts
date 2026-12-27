/** Utilidades de treino: programas de varias semanas, progressao e copia de fichas. */
import type { SupabaseClient } from '@supabase/supabase-js'

export type ProgType = 'none' | 'load' | 'reps'

/** Semana atual do programa (1..weeks) a partir da data de inicio */
export function currentWeek(start: string | null, weeks: number, today: string): number {
  if (!start || weeks <= 1) return 1
  const d = Math.floor((new Date(today + 'T12:00:00').getTime() - new Date(start + 'T12:00:00').getTime()) / 86400000)
  if (d < 0) return 1
  return Math.min(weeks, Math.floor(d / 7) + 1)
}

/** Soma `add` aos numeros de um texto de repeticoes ("12" -> "14", "8-12" -> "10-14") */
export function bumpReps(reps: string | null, add: number): string {
  const r = reps ?? ''
  if (!add) return r
  return r.replace(/\d+/g, (n) => String(Number(n) + add))
}

export function toNum(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null
  const n = Number(String(v).replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

/** Meta da semana para um exercicio */
export function weekTarget(
  base: { load_kg: number | null; reps: string | null },
  p: { weeks: number; progression_type: ProgType; progression_step: number },
  week: number,
): { load: number | null; reps: string } {
  const k = Math.max(0, week - 1)
  if (p.progression_type === 'load' && base.load_kg != null) return { load: Math.round((base.load_kg + p.progression_step * k) * 10) / 10, reps: base.reps ?? '' }
  if (p.progression_type === 'reps') return { load: base.load_kg, reps: bumpReps(base.reps, Math.round(p.progression_step * k)) }
  return { load: base.load_kg, reps: base.reps ?? '' }
}

export type PlanSrc = { name: string; split_type: string; notes: string | null; weeks: number; progression_type: string; progression_step: number }

/**
 * Copia uma ficha (com todos os exercicios) para um novo registro.
 * Serve para: salvar como modelo, aplicar modelo a alunos e duplicar treino.
 */
export async function clonePlan(
  supabase: SupabaseClient,
  fromId: string,
  to: { trainerId: string; studentId: string | null; isTemplate: boolean; name: string; startDate?: string | null; status?: string },
): Promise<{ id?: string; error?: string }> {
  const { data: src, error: e1 } = await supabase.from('workout_plans').select('name, split_type, notes, weeks, progression_type, progression_step').eq('id', fromId).maybeSingle()
  if (e1 || !src) return { error: e1?.message ?? 'Treino de origem não encontrado.' }
  const s = src as PlanSrc
  const start = to.startDate ?? null
  const end = start && s.weeks > 1 ? new Date(new Date(start + 'T12:00:00').getTime() + (s.weeks * 7 - 1) * 86400000).toISOString().slice(0, 10) : null
  const { data: np, error: e2 } = await supabase.from('workout_plans').insert({
    student_id: to.studentId, trainer_id: to.trainerId, is_template: to.isTemplate, name: to.name, split_type: s.split_type, notes: s.notes,
    weeks: s.weeks, progression_type: s.progression_type, progression_step: s.progression_step,
    start_date: to.isTemplate ? null : start, end_date: to.isTemplate ? null : end, status: to.status ?? (to.isTemplate ? 'draft' : 'active'),
  }).select('id').single()
  if (e2 || !np) return { error: e2?.message ?? 'Erro ao criar a cópia.' }
  const { data: ex, error: e3 } = await supabase.from('workout_exercises').select('exercise_id, day_label, order_index, sets, reps, rest_seconds, load_kg, rpe, notes, superset_group').eq('workout_plan_id', fromId).order('order_index')
  if (e3) return { error: e3.message }
  if (ex && ex.length) {
    const rows = ex.map((x) => ({ ...x, workout_plan_id: np.id }))
    const { error: e4 } = await supabase.from('workout_exercises').insert(rows)
    if (e4) { await supabase.from('workout_plans').delete().eq('id', np.id); return { error: e4.message } }
  }
  return { id: np.id }
}
