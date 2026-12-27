'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, ClipboardCheck, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { EvolutionChart } from '@/components/admin/evolution-chart'
import { useSession } from '@/lib/use-session'
import { calc, MEASURES, num } from '@/lib/assessment'
import { dateBR, todayISO } from '@/lib/format'

type A = { id: string; student_id: string; assessment_date: string; weight: number | null; height: number | null; bmi: number | null; body_fat_pct: number | null; fat_mass: number | null; lean_mass: number | null; measurements: Record<string, number> | null; notes: string | null }
type Stu = { id: string; full_name: string | null }

export default function AvaliacoesPage() {
  const { session, supabase } = useSession()
  const [students, setStudents] = useState<Stu[]>([])
  const [sel, setSel] = useState('')
  const [rows, setRows] = useState<A[]>([])
  const [open, setOpen] = useState(false)
  const [f, setF] = useState<Record<string, string>>({})
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => { supabase.from('students').select('id, full_name').order('full_name').then(({ data }) => { setStudents(data ?? []); if (data?.[0]) setSel((s) => s || data[0].id) }) }, [supabase])
  const load = useCallback(async () => {
    if (!sel) return setRows([])
    const { data } = await supabase.from('assessments').select('*').eq('student_id', sel).order('assessment_date')
    setRows((data as A[]) ?? [])
  }, [supabase, sel])
  useEffect(() => { load() }, [load])

  const preview = useMemo(() => calc(num(f.weight ?? ''), num(f.height ?? ''), num(f.body_fat_pct ?? '')), [f])
  const chart = rows.map((r) => ({ date: dateBR(r.assessment_date).slice(0, 5), weight: r.weight, body_fat_pct: r.body_fat_pct, lean_mass: r.lean_mass }))

  function openNew() {
    const last = rows[rows.length - 1]
    setF({ date: todayISO(), height: last?.height ? String(last.height) : '' })
    setErr(''); setOpen(true)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!session || !sel) return
    const weight = num(f.weight ?? ''), height = num(f.height ?? ''), fatPct = num(f.body_fat_pct ?? '')
    if (weight == null) return setErr('Informe o peso.')
    const measurements: Record<string, number> = {}
    MEASURES.forEach(([k]) => { const v = num(f[k] ?? ''); if (v != null) measurements[k] = v })
    setSaving(true); setErr('')
    const { error } = await supabase.from('assessments').insert({
      student_id: sel, trainer_id: session.userId, assessment_date: f.date || todayISO(),
      weight, height, body_fat_pct: fatPct, muscle_mass: num(f.muscle_mass ?? ''), ...calc(weight, height, fatPct), measurements, notes: (f.notes ?? '').trim() || null,
    })
    setSaving(false)
    if (error) return setErr(error.message)
    setOpen(false); load()
  }

  async function remove(a: A) {
    if (!confirm(`Excluir a avaliação de ${dateBR(a.assessment_date)}?`)) return
    const { error } = await supabase.from('assessments').delete().eq('id', a.id)
    if (error) return alert(error.message)
    load()
  }
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }))

  return (
    <div>
      <PageHeader icon={ClipboardCheck} title="Avaliações" subtitle="Avaliação física e evolução por aluno" action={<Button onClick={openNew} disabled={!sel}><Plus className="w-4 h-4" /> Nova Avaliação</Button>} />
      <select value={sel} onChange={(e) => setSel(e.target.value)} className={inputCls + ' sm:w-80 mb-6'}>
        {students.length === 0 && <option value="">Cadastre um aluno primeiro</option>}
        {students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
      </select>

      {sel && (<>
        <Card className="mb-6"><h2 className="font-semibold mb-4">Evolução</h2><EvolutionChart data={chart} /></Card>
        <Card className="!p-0 overflow-hidden">
          {rows.length === 0 ? <Empty>Nenhuma avaliação deste aluno.</Empty> : (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] border-b border-[var(--gray-dark)]"><th className="px-5 py-3">Data</th><th className="px-5 py-3">Peso</th><th className="px-5 py-3">Altura</th><th className="px-5 py-3">IMC</th><th className="px-5 py-3">% Gord.</th><th className="px-5 py-3">M. gorda</th><th className="px-5 py-3">M. magra</th><th /></tr></thead>
              <tbody>{[...rows].reverse().map((a) => (
                <tr key={a.id} className="border-b border-[var(--gray-dark)] last:border-0">
                  <td className="px-5 py-3">{dateBR(a.assessment_date)}</td><td className="px-5 py-3">{a.weight ?? '—'} kg</td><td className="px-5 py-3">{a.height ?? '—'} cm</td><td className="px-5 py-3">{a.bmi ?? '—'}</td><td className="px-5 py-3">{a.body_fat_pct ?? '—'}{a.body_fat_pct != null && '%'}</td><td className="px-5 py-3">{a.fat_mass ?? '—'}</td><td className="px-5 py-3">{a.lean_mass ?? '—'}</td>
                  <td className="px-5 py-3 text-right"><button onClick={() => remove(a)} className="p-2 text-[var(--gray-text)] hover:text-red-400"><Trash2 className="w-4 h-4" /></button></td>
                </tr>))}</tbody>
            </table></div>
          )}
        </Card>
      </>)}

      <Modal wide open={open} onClose={() => setOpen(false)} title="Nova avaliação">
        <form onSubmit={save} className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="Data"><input type="date" value={f.date ?? ''} onChange={set('date')} className={inputCls} /></Field>
            <Field label="Peso (kg) *"><input value={f.weight ?? ''} onChange={set('weight')} inputMode="decimal" className={inputCls} /></Field>
            <Field label="Altura (cm)"><input value={f.height ?? ''} onChange={set('height')} inputMode="decimal" className={inputCls} /></Field>
            <Field label="% Gordura"><input value={f.body_fat_pct ?? ''} onChange={set('body_fat_pct')} inputMode="decimal" className={inputCls} /></Field>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center text-sm">
            <div className="rounded-lg bg-black/40 p-3"><p className="text-xs text-[var(--gray-text)]">IMC</p><p className="font-semibold text-[var(--gold)]">{preview.bmi ?? '—'}</p></div>
            <div className="rounded-lg bg-black/40 p-3"><p className="text-xs text-[var(--gray-text)]">Massa gorda (kg)</p><p className="font-semibold text-[var(--gold)]">{preview.fat_mass ?? '—'}</p></div>
            <div className="rounded-lg bg-black/40 p-3"><p className="text-xs text-[var(--gray-text)]">Massa magra (kg)</p><p className="font-semibold text-[var(--gold)]">{preview.lean_mass ?? '—'}</p></div>
          </div>
          <div><p className="text-sm text-[var(--gray-text)] mb-2">Medidas (cm)</p>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">{MEASURES.map(([k, l]) => <Field key={k} label={l}><input value={f[k] ?? ''} onChange={set(k)} inputMode="decimal" className={inputCls} /></Field>)}</div>
          </div>
          <Field label="Observações"><textarea rows={2} value={f.notes ?? ''} onChange={set('notes')} className={inputCls} /></Field>
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-end gap-3"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar avaliação'}</Button></div>
        </form>
      </Modal>
    </div>
  )
}
