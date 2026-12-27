'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, ClipboardCheck, Trash2, Eye, ScanLine, Pencil } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { InBodyForm } from '@/components/admin/inbody-form'
import { CompareTable, InBodyReport, MetricChart } from '@/components/admin/inbody-views'
import { SegmentComparison3D } from '@/components/avaliacoes/SegmentComparison3D'
import { useSession } from '@/lib/use-session'
import { calc, MEASURES, num } from '@/lib/assessment'
import { Assessment, fmt, fromForm, toForm } from '@/lib/inbody'
import { dateBR, todayISO } from '@/lib/format'

type Stu = { id: string; full_name: string | null; gender: string | null }

export default function AvaliacoesPage() {
  const { session, supabase } = useSession()
  const [students, setStudents] = useState<Stu[]>([])
  const [sel, setSel] = useState('')
  const [rows, setRows] = useState<Assessment[]>([])
  const [mode, setMode] = useState<null | 'manual' | 'inbody'>(null)
  const [editing, setEditing] = useState<Assessment | null>(null)
  const [f, setF] = useState<Record<string, string>>({})
  const [file, setFile] = useState<Blob | null>(null)
  const [view, setView] = useState<Assessment | null>(null)
  const [viewImg, setViewImg] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => { supabase.from('students').select('id, full_name, gender').order('full_name').then(({ data }) => { setStudents((data as Stu[]) ?? []); if (data?.[0]) setSel((s) => s || data[0].id) }) }, [supabase])
  const load = useCallback(async () => {
    if (!sel) return setRows([])
    const { data } = await supabase.from('assessments').select('*').eq('student_id', sel).order('assessment_date')
    setRows((data as Assessment[]) ?? [])
  }, [supabase, sel])
  useEffect(() => { load() }, [load])

  const preview = useMemo(() => calc(num(f.weight ?? ''), num(f.height ?? ''), num(f.body_fat_pct ?? '')), [f])
  const patch = (p: Record<string, string>) => setF((x) => ({ ...x, ...p }))
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => patch({ [k]: e.target.value })

  function openNew(m: 'manual' | 'inbody') {
    const last = rows[rows.length - 1]
    setEditing(null); setFile(null); setErr('')
    setF({ date: todayISO(), height: last?.height ? String(last.height).replace('.', ',') : '', age: last?.inbody?.age ? String(last.inbody.age) : '', sex: last?.inbody?.sex ?? '' })
    setMode(m)
  }
  function openEdit(a: Assessment) {
    setEditing(a); setFile(null); setErr('')
    const base = toForm(a)
    MEASURES.forEach(([k]) => { base['m_' + k] = a.measurements?.[k] != null ? String(a.measurements[k]).replace('.', ',') : '' })
    setF(base); setMode(a.source === 'inbody' ? 'inbody' : 'manual')
  }

  async function uploadReport() {
    if (!file) return editing?.report_path ?? null
    const path = `${sel}/${Date.now()}.jpg`
    const { error } = await supabase.storage.from('assessment-reports').upload(path, file, { contentType: 'image/jpeg' })
    if (error) throw new Error('Não foi possível guardar a imagem do laudo: ' + error.message)
    return path
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!session || !sel) return
    setSaving(true); setErr('')
    try {
      let row: Record<string, unknown>
      if (mode === 'inbody') {
        const { columns, inbody } = fromForm(f)
        if (!columns.assessment_date) throw new Error('Informe a data do exame.')
        if (columns.weight == null) throw new Error('Informe o peso.')
        row = { ...columns, inbody, source: 'inbody', report_path: await uploadReport() }
      } else {
        const weight = num(f.weight ?? ''), height = num(f.height ?? ''), pct = num(f.body_fat_pct ?? '')
        if (weight == null) throw new Error('Informe o peso.')
        const measurements: Record<string, number> = {}
        MEASURES.forEach(([k]) => { const v = num(f['m_' + k] ?? ''); if (v != null) measurements[k] = v })
        row = { assessment_date: f.date || todayISO(), weight, height, body_fat_pct: pct, muscle_mass: num(f.muscle_mass ?? ''), ...calc(weight, height, pct), measurements, notes: (f.notes ?? '').trim() || null, source: 'manual' }
      }
      const { error } = editing ? await supabase.from('assessments').update(row).eq('id', editing.id) : await supabase.from('assessments').insert({ ...row, student_id: sel, trainer_id: session.userId })
      if (error) throw new Error(error.message)
      setMode(null); load()
    } catch (x) { setErr(x instanceof Error ? x.message : 'Erro ao salvar.') }
    setSaving(false)
  }

  async function remove(a: Assessment) {
    if (!confirm(`Excluir a avaliação de ${dateBR(a.assessment_date)}?`)) return
    const { error } = await supabase.from('assessments').delete().eq('id', a.id)
    if (error) return alert(error.message)
    if (a.report_path) await supabase.storage.from('assessment-reports').remove([a.report_path])
    load()
  }

  async function openView(a: Assessment) {
    setView(a); setViewImg(null)
    if (a.report_path) { const { data } = await supabase.storage.from('assessment-reports').createSignedUrl(a.report_path, 600); setViewImg(data?.signedUrl ?? null) }
  }

  return (
    <div>
      <PageHeader icon={ClipboardCheck} title="Avaliações" subtitle="Avaliação física, laudos InBody, comparações e evolução" action={
        <div className="flex gap-2 flex-wrap">
          <Button variant="secondary" onClick={() => openNew('manual')} disabled={!sel}><Plus className="w-4 h-4" /> Avaliação simples</Button>
          <Button onClick={() => openNew('inbody')} disabled={!sel}><ScanLine className="w-4 h-4" /> Lançar InBody</Button>
        </div>} />
      <select value={sel} onChange={(e) => setSel(e.target.value)} className={inputCls + ' sm:w-80 mb-6'}>
        {students.length === 0 && <option value="">Cadastre um aluno primeiro</option>}
        {students.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
      </select>

      {sel && (<div className="space-y-6">
        <SegmentoAluno rows={rows} gender={students.find((x) => x.id === sel)?.gender} supabase={supabase} studentId={sel}
          onSaveSex={async (sx) => { const g = sx === 'female' ? 'Feminino' : 'Masculino'; const { error } = await supabase.from('students').update({ gender: g }).eq('id', sel); if (error) alert('Não foi possível salvar: ' + error.message); else setStudents((l) => l.map((x) => x.id === sel ? { ...x, gender: g } : x)) }} />
        <MetricChart rows={rows} />
        <CompareTable key={rows.length + sel} rows={rows} />
        <Card className="!p-0 overflow-hidden">
          {rows.length === 0 ? <Empty>Nenhuma avaliação deste aluno.</Empty> : (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead><tr className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] border-b border-[var(--gray-dark)]"><th className="px-5 py-3">Data</th><th className="px-5 py-3">Tipo</th><th className="px-5 py-3">Peso</th><th className="px-5 py-3">IMC</th><th className="px-5 py-3">% Gord.</th><th className="px-5 py-3">M. muscular</th><th className="px-5 py-3">M. gorda</th><th /></tr></thead>
              <tbody>{[...rows].reverse().map((a) => (
                <tr key={a.id} className="border-b border-[var(--gray-dark)] last:border-0">
                  <td className="px-5 py-3">{dateBR(a.assessment_date)}</td><td className="px-5 py-3 text-[var(--gray-text)]">{a.source === 'inbody' ? 'InBody' : 'Simples'}</td>
                  <td className="px-5 py-3">{fmt(a.weight)} kg</td><td className="px-5 py-3">{fmt(a.bmi)}</td><td className="px-5 py-3">{a.body_fat_pct != null ? fmt(a.body_fat_pct) + '%' : '—'}</td><td className="px-5 py-3">{fmt(a.muscle_mass)}</td><td className="px-5 py-3">{fmt(a.fat_mass)}</td>
                  <td className="px-5 py-3"><div className="flex justify-end">
                    <button title="Ver laudo" onClick={() => openView(a)} className="p-2 text-[var(--gray-text)] hover:text-[var(--gold)]"><Eye className="w-4 h-4" /></button>
                    <button title="Editar" onClick={() => openEdit(a)} className="p-2 text-[var(--gray-text)] hover:text-[var(--gold)]"><Pencil className="w-4 h-4" /></button>
                    <button title="Excluir" onClick={() => remove(a)} className="p-2 text-[var(--gray-text)] hover:text-red-400"><Trash2 className="w-4 h-4" /></button></div></td>
                </tr>))}</tbody>
            </table></div>)}
        </Card>
      </div>)}

      <Modal wide open={mode != null} onClose={() => setMode(null)} title={`${editing ? 'Editar' : 'Nova'} avaliação ${mode === 'inbody' ? 'InBody' : 'simples'}`}>
        <form onSubmit={save} className="space-y-4">
          {mode === 'inbody' ? <InBodyForm f={f} set={patch} onFile={setFile} /> : (<>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <Field label="Data"><input type="date" value={f.date ?? ''} onChange={set('date')} className={inputCls} /></Field>
              <Field label="Peso (kg) *"><input value={f.weight ?? ''} onChange={set('weight')} inputMode="decimal" className={inputCls} /></Field>
              <Field label="Altura (cm)"><input value={f.height ?? ''} onChange={set('height')} inputMode="decimal" className={inputCls} /></Field>
              <Field label="% Gordura"><input value={f.body_fat_pct ?? ''} onChange={set('body_fat_pct')} inputMode="decimal" className={inputCls} /></Field>
              <Field label="Massa muscular (kg)"><input value={f.muscle_mass ?? ''} onChange={set('muscle_mass')} inputMode="decimal" className={inputCls} /></Field>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center text-sm">
              <div className="rounded-lg bg-black/40 p-3"><p className="text-xs text-[var(--gray-text)]">IMC</p><p className="font-semibold text-[var(--gold)]">{preview.bmi ?? '—'}</p></div>
              <div className="rounded-lg bg-black/40 p-3"><p className="text-xs text-[var(--gray-text)]">Massa gorda (kg)</p><p className="font-semibold text-[var(--gold)]">{preview.fat_mass ?? '—'}</p></div>
              <div className="rounded-lg bg-black/40 p-3"><p className="text-xs text-[var(--gray-text)]">Massa magra (kg)</p><p className="font-semibold text-[var(--gold)]">{preview.lean_mass ?? '—'}</p></div>
            </div>
            <div><p className="text-sm text-[var(--gray-text)] mb-2">Medidas (cm)</p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">{MEASURES.map(([k, l]) => <Field key={k} label={l}><input value={f['m_' + k] ?? ''} onChange={set('m_' + k)} inputMode="decimal" className={inputCls} /></Field>)}</div></div>
            <Field label="Observações"><textarea rows={2} value={f.notes ?? ''} onChange={set('notes')} className={inputCls} /></Field>
          </>)}
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-end gap-3 sticky bottom-0 bg-[var(--graphite)] py-3"><Button type="button" variant="ghost" onClick={() => setMode(null)}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar avaliação'}</Button></div>
        </form>
      </Modal>

      <Modal wide open={view != null} onClose={() => setView(null)} title={view ? `Avaliação de ${dateBR(view.assessment_date)}` : ''}>
        {view && <div className="space-y-6">
          {view.inbody && (view.inbody.seg_lean || view.inbody.seg_fat)
            ? <SegmentComparison3D a={view} previous={[...rows].reverse().find((r) => r.assessment_date < view.assessment_date && r.inbody?.seg_lean) ?? null} studentGender={students.find((x) => x.id === sel)?.gender} reportUrl={viewImg}
                onSaveSex={async (sx) => { const g = sx === 'female' ? 'Feminino' : 'Masculino'; const { error } = await supabase.from('students').update({ gender: g }).eq('id', sel); if (error) alert('Não foi possível salvar: ' + error.message); else setStudents((l) => l.map((x) => x.id === sel ? { ...x, gender: g } : x)) }} />
            : viewImg && <a href={viewImg} target="_blank" rel="noreferrer" className="block text-sm text-[var(--gold)] hover:underline">Abrir imagem original do laudo →</a>}
          <InBodyReport a={view} /></div>}
      </Modal>
    </div>
  )
}

/** Análise segmentar 3D direto na tela (escolhe a avaliação; usa a anterior para a variação) */
function SegmentoAluno({ rows, gender, supabase, studentId, onSaveSex }: { rows: Assessment[]; gender?: string | null; supabase: ReturnType<typeof useSession>['supabase']; studentId: string; onSaveSex: (s: 'female' | 'male') => Promise<void> }) {
  const withSeg = useMemo(() => [...rows].filter((r) => r.inbody?.seg_lean || r.inbody?.seg_fat).reverse(), [rows])
  const [id, setId] = useState('')
  const [img, setImg] = useState<string | null>(null)
  const cur = withSeg.find((r) => r.id === id) ?? withSeg[0]
  useEffect(() => { setId('') }, [studentId])
  useEffect(() => {
    setImg(null)
    if (cur?.report_path) supabase.storage.from('assessment-reports').createSignedUrl(cur.report_path, 600).then(({ data }) => setImg(data?.signedUrl ?? null))
  }, [cur, supabase])
  if (!cur) return null
  const prev = withSeg.find((r) => r.assessment_date < cur.assessment_date) ?? null
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="font-semibold">Análise segmentar</h2>
        <select value={cur.id} onChange={(e) => setId(e.target.value)} className={inputCls + ' sm:w-48 !py-2'}>{withSeg.map((r) => <option key={r.id} value={r.id}>{dateBR(r.assessment_date)}</option>)}</select>
      </div>
      <SegmentComparison3D a={cur} previous={prev} studentGender={gender} reportUrl={img} onSaveSex={onSaveSex} />
    </Card>
  )
}
