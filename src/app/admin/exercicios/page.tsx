'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Plus, Search, Dumbbell, Pencil, Trash2, Play } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { useSession } from '@/lib/use-session'

type Ex = { id: string; name: string; muscle_group: string; equipment: string | null; video_url: string | null; instructions: string | null }
const empty = { name: '', muscle_group: '', equipment: '', video_url: '', instructions: '' }

export default function ExerciciosPage() {
  const { session, supabase } = useSession()
  const [rows, setRows] = useState<Ex[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('all')
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState(empty)
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('exercises').select('id, name, muscle_group, equipment, video_url, instructions').order('muscle_group').order('name')
    setRows(data ?? []); setLoading(false)
  }, [supabase])
  useEffect(() => { load() }, [load])

  const groups = useMemo(() => Array.from(new Set(rows.map((r) => r.muscle_group))).sort(), [rows])
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return rows.filter((r) => (group === 'all' || r.muscle_group === group) && (!t || r.name.toLowerCase().includes(t)))
  }, [rows, q, group])
  const grouped = useMemo(() => {
    const m = new Map<string, Ex[]>()
    list.forEach((r) => m.set(r.muscle_group, [...(m.get(r.muscle_group) ?? []), r]))
    return Array.from(m.entries())
  }, [list])

  function openNew() { setEditing(null); setForm(empty); setErr(''); setOpen(true) }
  function openEdit(r: Ex) {
    setEditing(r.id); setForm({ name: r.name, muscle_group: r.muscle_group, equipment: r.equipment ?? '', video_url: r.video_url ?? '', instructions: r.instructions ?? '' }); setErr(''); setOpen(true)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    if (!form.name.trim() || !form.muscle_group.trim()) return setErr('Nome e grupo muscular são obrigatórios.')
    setSaving(true); setErr('')
    const payload = { name: form.name.trim(), muscle_group: form.muscle_group.trim(), equipment: form.equipment.trim() || null, video_url: form.video_url.trim() || null, instructions: form.instructions.trim() || null }
    const { error } = editing ? await supabase.from('exercises').update(payload).eq('id', editing) : await supabase.from('exercises').insert({ ...payload, organization_id: session.orgId })
    setSaving(false)
    if (error) return setErr('Não foi possível salvar: ' + error.message)
    setOpen(false); load()
  }

  async function remove(r: Ex) {
    if (!confirm(`Excluir o exercício "${r.name}"?`)) return
    const { error } = await supabase.from('exercises').delete().eq('id', r.id)
    if (error) return alert(error.message.includes('foreign') ? 'Este exercício está em uso em algum treino e não pode ser excluído.' : error.message)
    load()
  }
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))

  return (
    <div>
      <PageHeader icon={Dumbbell} title="Exercícios" subtitle={`${rows.length} exercícios na biblioteca`} action={<Button onClick={openNew}><Plus className="w-4 h-4" /> Novo Exercício</Button>} />
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-text)]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar exercício..." className={inputCls + ' pl-10'} />
        </div>
        <select value={group} onChange={(e) => setGroup(e.target.value)} className={inputCls + ' sm:w-56'}>
          <option value="all">Todos os grupos</option>
          {groups.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>

      {loading ? <Empty>Carregando...</Empty> : grouped.length === 0 ? <Empty>Nenhum exercício encontrado.</Empty> : (
        <div className="space-y-6">
          {grouped.map(([g, items]) => (
            <div key={g}>
              <h2 className="text-sm uppercase tracking-wider text-[var(--gold)] mb-3">{g} <span className="text-[var(--gray-text)]">({items.length})</span></h2>
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {items.map((r) => (
                  <Card key={r.id} className="!p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-[var(--gray-text)] mt-0.5">{r.equipment || 'Sem equipamento definido'}</div>
                    </div>
                    <div className="flex shrink-0">
                      {r.video_url && <a href={r.video_url} target="_blank" rel="noreferrer" title="Ver vídeo" className="p-2 text-[var(--gray-text)] hover:text-[var(--gold)]"><Play className="w-4 h-4" /></a>}
                      <button title="Editar" onClick={() => openEdit(r)} className="p-2 text-[var(--gray-text)] hover:text-[var(--gold)]"><Pencil className="w-4 h-4" /></button>
                      <button title="Excluir" onClick={() => remove(r)} className="p-2 text-[var(--gray-text)] hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar exercício' : 'Novo exercício'}>
        <form onSubmit={save} className="space-y-4">
          <Field label="Nome *"><input value={form.name} onChange={set('name')} className={inputCls} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Grupo muscular *"><input list="grupos" value={form.muscle_group} onChange={set('muscle_group')} className={inputCls} /><datalist id="grupos">{groups.map((g) => <option key={g} value={g} />)}</datalist></Field>
            <Field label="Equipamento"><input value={form.equipment} onChange={set('equipment')} className={inputCls} /></Field>
          </div>
          <Field label="Link do vídeo (YouTube, Instagram...)"><input value={form.video_url} onChange={set('video_url')} className={inputCls} /></Field>
          <Field label="Instruções de execução"><textarea rows={3} value={form.instructions} onChange={set('instructions')} className={inputCls} /></Field>
          {err && <Notice type="erro">{err}</Notice>}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
