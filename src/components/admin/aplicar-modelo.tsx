'use client'

import { useEffect, useMemo, useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Field, Notice, inputCls } from '@/components/ui/form'
import { useSession } from '@/lib/use-session'
import { todayISO } from '@/lib/format'
import { clonePlan } from '@/lib/workout'

type Stu = { id: string; full_name: string | null; status: string | null }

/** Aplica um modelo (ou copia um treino) a um ou vários alunos de uma vez. */
export function AplicarModelo({ open, onClose, templateId, templateName, onDone }: { open: boolean; onClose: () => void; templateId: string; templateName: string; onDone?: (n: number) => void }) {
  const { session, supabase } = useSession()
  const [students, setStudents] = useState<Stu[]>([])
  const [sel, setSel] = useState<Set<string>>(new Set())
  const [q, setQ] = useState('')
  const [start, setStart] = useState(todayISO())
  const [closePrev, setClosePrev] = useState(true)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; s: string } | null>(null)

  useEffect(() => {
    if (!open) return
    setSel(new Set()); setMsg(null); setQ(''); setStart(todayISO())
    supabase.from('students').select('id, full_name, status').order('full_name').then(({ data }) => setStudents((data as Stu[]) ?? []))
  }, [open, supabase])

  const list = useMemo(() => students.filter((s) => !q || (s.full_name ?? '').toLowerCase().includes(q.toLowerCase())), [students, q])
  const allOn = list.length > 0 && list.every((s) => sel.has(s.id))
  const toggle = (id: string) => setSel((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const toggleAll = () => setSel((p) => { const n = new Set(p); list.forEach((s) => (allOn ? n.delete(s.id) : n.add(s.id))); return n })

  async function aplicar() {
    if (!session) return
    if (sel.size === 0) return setMsg({ t: 'erro', s: 'Escolha pelo menos um aluno.' })
    setBusy(true); setMsg(null)
    let ok = 0; const fails: string[] = []
    for (const id of sel) {
      if (closePrev) await supabase.from('workout_plans').update({ status: 'completed' }).eq('student_id', id).eq('is_template', false).eq('status', 'active')
      const r = await clonePlan(supabase, templateId, { trainerId: session.userId, studentId: id, isTemplate: false, name: templateName, startDate: start || null })
      if (r.error) fails.push(`${students.find((s) => s.id === id)?.full_name ?? 'aluno'}: ${r.error}`); else ok++
    }
    setBusy(false)
    if (fails.length) setMsg({ t: 'erro', s: `Aplicado para ${ok} aluno(s). Falhou: ${fails.join(' | ')}` })
    else { setMsg({ t: 'ok', s: `Pronto! O treino foi aplicado a ${ok} aluno(s). Você pode ajustar a ficha de cada um em Treinos.` }); setSel(new Set()) }
    onDone?.(ok)
  }

  return (
    <Modal open={open} onClose={onClose} title={`Aplicar "${templateName}"`}>
      <div className="space-y-4">
        <Field label="Buscar aluno"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Digite o nome..." className={inputCls} /></Field>
        <div className="border border-[var(--gray-dark)] rounded-lg max-h-64 overflow-y-auto divide-y divide-[var(--gray-dark)]">
          <label className="flex items-center gap-3 px-4 py-2.5 text-sm bg-[var(--black)]/40 cursor-pointer"><input type="checkbox" checked={allOn} onChange={toggleAll} /> Selecionar todos os alunos da lista ({list.length})</label>
          {list.length === 0 ? <p className="px-4 py-6 text-sm text-center text-[var(--gray-text)]">Nenhum aluno encontrado.</p> : list.map((s) => (
            <label key={s.id} className="flex items-center gap-3 px-4 py-2.5 text-sm cursor-pointer hover:bg-[var(--black)]/30"><input type="checkbox" checked={sel.has(s.id)} onChange={() => toggle(s.id)} /> <span className="flex-1">{s.full_name}</span>{s.status && s.status !== 'active' && <span className="text-xs text-[var(--gray-text)]">{s.status}</span>}</label>
          ))}
        </div>
        <Field label="Início do programa"><input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={inputCls} /></Field>
        <label className="flex items-start gap-3 text-sm cursor-pointer"><input type="checkbox" className="mt-1" checked={closePrev} onChange={(e) => setClosePrev(e.target.checked)} /> <span>Marcar como <b>concluído</b> o treino ativo anterior de cada aluno <span className="text-[var(--gray-text)]">(nada é apagado; o histórico continua)</span></span></label>
        {msg && <Notice type={msg.t}>{msg.s}</Notice>}
        <div className="flex justify-end gap-3"><Button type="button" variant="ghost" onClick={onClose}>Fechar</Button><Button type="button" disabled={busy} onClick={aplicar}>{busy ? 'Aplicando...' : `Aplicar a ${sel.size} aluno(s)`}</Button></div>
      </div>
    </Modal>
  )
}
