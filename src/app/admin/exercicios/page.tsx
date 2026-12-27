'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Plus, Search, Dumbbell, Pencil, Trash2, Play, Info, X, ImageIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { useSession } from '@/lib/use-session'
import { VideoModal, type VideoInfo } from '@/components/shared/video-player'
import { ExerciseGallery, ExerciseThumb } from '@/components/shared/exercise-media'
import { primaryMedia, useExerciseMedia, visibleMedia } from '@/lib/exercise-media'

type Ex = {
  id: string; name: string; muscle_group: string; equipment: string | null; video_url: string | null; video_path: string | null; instructions: string | null
  organization_id?: string | null; modality?: string | null; difficulty?: string | null; secondary_muscles?: string[] | null
  start_position?: string | null; movement?: string | null; breathing?: string | null; common_errors?: string | null; precautions?: string | null; is_active?: boolean | null
}

const GROUPS = ['Peitoral', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Quadríceps', 'Posterior de coxa', 'Glúteos', 'Panturrilhas', 'Abdômen', 'Lombar', 'Antebraços']
const MODALITIES = ['Peso livre', 'Máquina', 'Polia/cabo', 'Peso corporal', 'Funcional']
const LEVELS = ['Iniciante', 'Intermediário', 'Avançado']
const EQUIP = ['Barra', 'Halteres', 'Máquina', 'Polia', 'Smith', 'Banco', 'Peso corporal', 'Kettlebell', 'Anilha']
const FULL = 'id, name, muscle_group, equipment, video_url, video_path, instructions, organization_id, modality, difficulty, secondary_muscles, start_position, movement, breathing, common_errors, precautions, is_active'
const BASE = 'id, name, muscle_group, equipment, video_url, video_path, instructions'
const empty = { name: '', muscle_group: '', equipment: '', modality: '', difficulty: '', secondary: '', video_url: '', instructions: '', start_position: '', movement: '', breathing: '', common_errors: '', precautions: '', is_active: true }
type Form = typeof empty

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export default function ExerciciosPage() {
  const { session, supabase } = useSession()
  const [rows, setRows] = useState<Ex[]>([])
  const [loading, setLoading] = useState(true)
  const [upgraded, setUpgraded] = useState(true)
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('all')
  const [modality, setModality] = useState('all')
  const [equip, setEquip] = useState('all')
  const [level, setLevel] = useState('all')
  const [showInactive, setShowInactive] = useState(false)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState<Form>(empty)
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [vfile, setVfile] = useState<File | null>(null)
  const [clearVid, setClearVid] = useState(false)
  const [watch, setWatch] = useState<VideoInfo | null>(null)
  const [detail, setDetail] = useState<Ex | null>(null)
  const { byEx } = useExerciseMedia()

  const load = useCallback(async () => {
    const full = await supabase.from('exercises').select(FULL).order('muscle_group').order('name')
    if (!full.error) { setUpgraded(true); setRows((full.data as unknown as Ex[]) ?? []) } else {
      const base = await supabase.from('exercises').select(BASE).order('muscle_group').order('name')
      setUpgraded(false); setRows((base.data as unknown as Ex[]) ?? [])
    }
    setLoading(false)
  }, [supabase])
  useEffect(() => { load() }, [load])

  const groups = useMemo(() => {
    const extra = Array.from(new Set(rows.map((r) => r.muscle_group))).filter((g) => !GROUPS.includes(g)).sort()
    return [...GROUPS.filter((g) => rows.some((r) => r.muscle_group === g)), ...extra]
  }, [rows])
  const list = useMemo(() => {
    const t = norm(q.trim())
    return rows.filter((r) =>
      (showInactive || r.is_active !== false) &&
      (group === 'all' || r.muscle_group === group) &&
      (modality === 'all' || r.modality === modality) &&
      (level === 'all' || r.difficulty === level) &&
      (equip === 'all' || norm(r.equipment ?? '').includes(norm(equip))) &&
      (!t || norm(r.name).includes(t) || norm(r.muscle_group).includes(t)))
  }, [rows, q, group, modality, level, equip, showInactive])
  const grouped = useMemo(() => {
    const m = new Map<string, Ex[]>()
    list.forEach((r) => m.set(r.muscle_group, [...(m.get(r.muscle_group) ?? []), r]))
    return groups.filter((g) => m.has(g)).map((g) => [g, m.get(g)!] as const)
  }, [list, groups])
  const filtering = q || group !== 'all' || modality !== 'all' || equip !== 'all' || level !== 'all'

  function openNew() { setVfile(null); setClearVid(false); setEditing(null); setForm(empty); setErr(''); setOpen(true) }
  function openEdit(r: Ex) {
    setVfile(null); setClearVid(false); setEditing(r.id); setDetail(null)
    setForm({ name: r.name, muscle_group: r.muscle_group, equipment: r.equipment ?? '', modality: r.modality ?? '', difficulty: r.difficulty ?? '', secondary: (r.secondary_muscles ?? []).join(', '), video_url: r.video_url ?? '', instructions: r.instructions ?? '', start_position: r.start_position ?? '', movement: r.movement ?? '', breathing: r.breathing ?? '', common_errors: r.common_errors ?? '', precautions: r.precautions ?? '', is_active: r.is_active !== false })
    setErr(''); setOpen(true)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    if (!form.name.trim() || !form.muscle_group.trim()) return setErr('Nome e grupo muscular são obrigatórios.')
    setSaving(true); setErr('')
    if (vfile && vfile.size > 50 * 1024 * 1024) { setSaving(false); return setErr('O vídeo passa de 50 MB. Reduza o tamanho ou use um link do YouTube.') }
    const cur = editing ? rows.find((x) => x.id === editing) : null
    let video_path: string | null = clearVid ? null : cur?.video_path ?? null
    if (vfile) {
      const ext = (vfile.name.split('.').pop() ?? 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '')
      const np = `${crypto.randomUUID()}.${ext}`
      const up = await supabase.storage.from('exercise-videos').upload(np, vfile, { contentType: vfile.type || 'video/mp4' })
      if (up.error) { setSaving(false); return setErr('Não foi possível enviar o vídeo: ' + up.error.message) }
      video_path = np
    }
    if (cur?.video_path && cur.video_path !== video_path) await supabase.storage.from('exercise-videos').remove([cur.video_path])
    const nn = (s: string) => s.trim() || null
    const base = { video_path, name: form.name.trim(), muscle_group: form.muscle_group.trim(), equipment: nn(form.equipment), video_url: nn(form.video_url), instructions: nn(form.instructions) }
    const extra = upgraded ? { modality: nn(form.modality), difficulty: nn(form.difficulty), secondary_muscles: form.secondary.split(',').map((s) => s.trim()).filter(Boolean), start_position: nn(form.start_position), movement: nn(form.movement), breathing: nn(form.breathing), common_errors: nn(form.common_errors), precautions: nn(form.precautions), is_active: form.is_active } : {}
    const payload = { ...base, ...extra }
    const { error } = editing ? await supabase.from('exercises').update(payload).eq('id', editing) : await supabase.from('exercises').insert({ ...payload, organization_id: session.orgId })
    setSaving(false)
    if (error) return setErr('Não foi possível salvar: ' + error.message)
    setOpen(false); load()
  }

  async function remove(r: Ex) {
    if (!confirm(`Excluir o exercício "${r.name}"?`)) return
    const { error } = await supabase.from('exercises').delete().eq('id', r.id)
    if (error) return alert(error.message.includes('foreign') ? 'Este exercício está em uso em algum treino. Desative-o em vez de excluir.' : error.message)
    load()
  }
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const clear = () => { setQ(''); setGroup('all'); setModality('all'); setEquip('all'); setLevel('all') }
  const hasVideo = (r: Ex) => !!(r.video_url || r.video_path)

  return (
    <div>
      <PageHeader icon={Dumbbell} title="Exercícios" subtitle={`${rows.filter((r) => r.is_active !== false).length} exercícios na biblioteca`} action={<div className="flex gap-2"><Link href="/admin/exercicios/midias" className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-[var(--gold)] text-[var(--gold)] text-sm font-semibold uppercase tracking-wider hover:bg-[rgba(198,164,92,0.1)]"><ImageIcon className="w-4 h-4" /> Biblioteca visual</Link><Button onClick={openNew}><Plus className="w-4 h-4" /> Novo Exercício</Button></div>} />
      {!upgraded && <div className="mb-4"><Notice type="info">Os filtros e a ficha completa dos exercícios serão ativados depois que a migration 016 for executada no Supabase.</Notice></div>}

      <div className="flex flex-col sm:flex-row gap-3 mb-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-text)]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar exercício ou grupo muscular..." className={inputCls + ' pl-10'} />
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
        <select value={group} onChange={(e) => setGroup(e.target.value)} className={inputCls}><option value="all">Todos os grupos</option>{groups.map((g) => <option key={g}>{g}</option>)}</select>
        <select value={modality} onChange={(e) => setModality(e.target.value)} className={inputCls} disabled={!upgraded}><option value="all">Todas as modalidades</option>{MODALITIES.map((g) => <option key={g}>{g}</option>)}</select>
        <select value={equip} onChange={(e) => setEquip(e.target.value)} className={inputCls}><option value="all">Todos os equipamentos</option>{EQUIP.map((g) => <option key={g}>{g}</option>)}</select>
        <select value={level} onChange={(e) => setLevel(e.target.value)} className={inputCls} disabled={!upgraded}><option value="all">Todos os níveis</option>{LEVELS.map((g) => <option key={g}>{g}</option>)}</select>
      </div>
      <div className="flex items-center justify-between mb-6 text-xs text-[var(--gray-text)]">
        <span>{list.length} {list.length === 1 ? 'exercício' : 'exercícios'}{filtering ? ' com os filtros' : ''}{filtering && <button onClick={clear} className="ml-3 inline-flex items-center gap-1 text-[var(--gold)] hover:underline"><X className="w-3 h-3" /> Limpar filtros</button>}</span>
        {upgraded && <label className="flex items-center gap-2"><input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} /> Mostrar inativos</label>}
      </div>

      {loading ? <Empty>Carregando...</Empty> : grouped.length === 0 ? <Empty>Nenhum exercício encontrado.</Empty> : (
        <div className="space-y-6">
          {grouped.map(([g, items]) => (
            <div key={g}>
              <h2 className="text-sm uppercase tracking-wider text-[var(--gold)] mb-3">{g} <span className="text-[var(--gray-text)]">({items.length})</span></h2>
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {items.map((r) => (
                  <Card key={r.id} className={`!p-4 flex items-start justify-between gap-3 ${r.is_active === false ? 'opacity-50' : ''}`}>
                    <ExerciseThumb media={primaryMedia(byEx.get(r.id), true)} name={r.name} className="w-20 h-16 shrink-0" />
                    <button onClick={() => setDetail(r)} className="min-w-0 text-left flex-1">
                      <div className="font-medium">{r.name}</div>
                      <div className="text-xs text-[var(--gray-text)] mt-0.5">{r.equipment || 'Sem equipamento definido'}</div>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {r.modality && <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--gray-dark)] text-[var(--gray-text)]">{r.modality}</span>}
                        {r.difficulty && <span className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--gold)]/15 text-[var(--gold)]">{r.difficulty}</span>}
                        {r.organization_id && <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/15 text-blue-300">Personalizado</span>}
                        {r.is_active === false && <span className="px-2 py-0.5 rounded-full text-[10px] bg-red-500/15 text-red-400">Inativo</span>}
                      </div>
                    </button>
                    <div className="flex shrink-0">
                      {hasVideo(r) && <button title="Ver vídeo" onClick={() => setWatch({ name: r.name, url: r.video_url, path: r.video_path, instructions: r.instructions, muscle_group: r.muscle_group })} className="p-2 text-[var(--gold)]"><Play className="w-4 h-4" /></button>}
                      <button title="Ver detalhes" onClick={() => setDetail(r)} className="p-2 text-[var(--gray-text)] hover:text-[var(--gold)]"><Info className="w-4 h-4" /></button>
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

      <VideoModal v={watch} onClose={() => setWatch(null)} />

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.name ?? ''}>
        {detail && (
          <div className="space-y-4 text-sm">
            <ExerciseGallery items={visibleMedia(byEx.get(detail.id), true)} name={detail.name} showStatus />
            <div className="flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs bg-[var(--gold)]/15 text-[var(--gold)]">{detail.muscle_group}</span>
              {detail.modality && <span className="px-2.5 py-1 rounded-full text-xs bg-[var(--gray-dark)] text-[var(--gray-text)]">{detail.modality}</span>}
              {detail.difficulty && <span className="px-2.5 py-1 rounded-full text-xs bg-[var(--gray-dark)] text-[var(--gray-text)]">{detail.difficulty}</span>}
              {detail.equipment && <span className="px-2.5 py-1 rounded-full text-xs bg-[var(--gray-dark)] text-[var(--gray-text)]">{detail.equipment}</span>}
            </div>
            {([['Músculos secundários', (detail.secondary_muscles ?? []).join(', ')], ['Descrição da execução', detail.instructions && detail.instructions === `${detail.start_position}. ${detail.movement}.` ? null : detail.instructions], ['Posição inicial', detail.start_position], ['Movimento correto', detail.movement], ['Respiração', detail.breathing], ['Erros comuns', detail.common_errors], ['Cuidados e contraindicações', detail.precautions]] as const).filter(([, v]) => v).map(([t, v]) => (
              <div key={t}><p className="text-xs uppercase tracking-wider text-[var(--gold)] mb-1">{t}</p><p className="text-[var(--gray-text)] leading-relaxed">{v}</p></div>
            ))}
            <p className="text-xs text-[var(--gray-text)] border-t border-[var(--gray-dark)] pt-3">Orientação geral. O profissional deve avaliar cada aluno antes de prescrever.</p>
            <div className="flex justify-end gap-3">
              {hasVideo(detail) && <Button type="button" variant="ghost" onClick={() => setWatch({ name: detail.name, url: detail.video_url, path: detail.video_path, instructions: detail.instructions, muscle_group: detail.muscle_group })}><Play className="w-4 h-4" /> Ver vídeo</Button>}
              <Button type="button" onClick={() => openEdit(detail)}><Pencil className="w-4 h-4" /> Editar</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar exercício' : 'Novo exercício'}>
        <form onSubmit={save} className="space-y-4">
          <Field label="Nome *"><input value={form.name} onChange={set('name')} className={inputCls} /></Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Grupo muscular *"><input list="grupos" value={form.muscle_group} onChange={set('muscle_group')} className={inputCls} /><datalist id="grupos">{GROUPS.map((g) => <option key={g} value={g} />)}</datalist></Field>
            <Field label="Equipamento"><input value={form.equipment} onChange={set('equipment')} className={inputCls} /></Field>
          </div>
          {upgraded && (<>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Modalidade"><select value={form.modality} onChange={set('modality')} className={inputCls}><option value="">—</option>{MODALITIES.map((m) => <option key={m}>{m}</option>)}</select></Field>
              <Field label="Nível"><select value={form.difficulty} onChange={set('difficulty')} className={inputCls}><option value="">—</option>{LEVELS.map((m) => <option key={m}>{m}</option>)}</select></Field>
            </div>
            <Field label="Músculos secundários" hint="Separe por vírgula."><input value={form.secondary} onChange={set('secondary')} className={inputCls} /></Field>
          </>)}
          <Field label="Vídeo de execução" hint="Envie um arquivo (MP4, até 50 MB) ou cole um link do YouTube, Vimeo ou Instagram. O aluno assiste dentro do sistema.">
            <div className="space-y-2">
              <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(e) => { setVfile(e.target.files?.[0] ?? null); setClearVid(false) }} className="block w-full text-sm text-[var(--gray-text)] file:mr-3 file:px-4 file:py-2 file:rounded-lg file:border-0 file:bg-[var(--gold)] file:text-black file:font-semibold" />
              {editing && rows.find((x) => x.id === editing)?.video_path && !vfile && <label className="flex items-center gap-2 text-xs text-[var(--gray-text)]"><input type="checkbox" checked={clearVid} onChange={(e) => setClearVid(e.target.checked)} /> Remover o vídeo enviado</label>}
              <input value={form.video_url} onChange={set('video_url')} placeholder="ou cole o link (https://youtube.com/...)" className={inputCls} />
            </div>
          </Field>
          <Field label="Descrição da execução"><textarea rows={3} value={form.instructions} onChange={set('instructions')} className={inputCls} /></Field>
          {upgraded && (<>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Posição inicial"><textarea rows={2} value={form.start_position} onChange={set('start_position')} className={inputCls} /></Field>
              <Field label="Movimento correto"><textarea rows={2} value={form.movement} onChange={set('movement')} className={inputCls} /></Field>
              <Field label="Respiração"><textarea rows={2} value={form.breathing} onChange={set('breathing')} className={inputCls} /></Field>
              <Field label="Erros comuns"><textarea rows={2} value={form.common_errors} onChange={set('common_errors')} className={inputCls} /></Field>
            </div>
            <Field label="Cuidados e contraindicações"><textarea rows={2} value={form.precautions} onChange={set('precautions')} className={inputCls} /></Field>
            <label className="flex items-center gap-2 text-sm text-[var(--gray-text)]"><input type="checkbox" checked={form.is_active} onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} /> Exercício ativo (aparece ao montar treinos)</label>
          </>)}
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
