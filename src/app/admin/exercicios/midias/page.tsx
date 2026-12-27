'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Check, Eye, ImageIcon, Info, Trash2, Upload, X } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { useSession } from '@/lib/use-session'
import { mediaSrc, ROLE_LABEL, useExerciseMedia, type ExMedia } from '@/lib/exercise-media'

type Ex = { id: string; name: string; muscle_group: string; equipment: string | null; video_url: string | null; video_path: string | null; is_active?: boolean | null }
type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected' | 'none'

const STATUS_LABEL = { pending: 'Aguardando', approved: 'Aprovada', rejected: 'Rejeitada' } as const
const STATUS_CLS = { pending: 'bg-yellow-500/15 text-yellow-300', approved: 'bg-[var(--success)]/15 text-[var(--success)]', rejected: 'bg-red-500/15 text-red-400' } as const
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const licenseOf = (m: ExMedia) => (m.license_name ?? '').toUpperCase()

export default function BibliotecaVisualPage() {
  const { session, supabase } = useSession()
  const { rows: media, enabled, ready, reload } = useExerciseMedia()
  const [exercises, setExercises] = useState<Ex[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [group, setGroup] = useState('all')
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; s: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [prov, setProv] = useState<ExMedia | null>(null)
  const [preview, setPreview] = useState<{ m: ExMedia; name: string } | null>(null)
  const [own, setOwn] = useState<Ex | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [role, setRole] = useState<ExMedia['role']>('primary')
  const [ownErr, setOwnErr] = useState('')

  const loadEx = useCallback(async () => {
    const full = await supabase.from('exercises').select('id, name, muscle_group, equipment, video_url, video_path, is_active').order('muscle_group').order('name')
    if (!full.error) setExercises((full.data as unknown as Ex[]) ?? [])
    else {
      const base = await supabase.from('exercises').select('id, name, muscle_group, equipment, video_url, video_path').order('muscle_group').order('name')
      setExercises((base.data as unknown as Ex[]) ?? [])
    }
    setLoading(false)
  }, [supabase])
  useEffect(() => { loadEx() }, [loadEx])

  const active = useMemo(() => exercises.filter((e) => e.is_active !== false), [exercises])
  const byEx = useMemo(() => { const m = new Map<string, ExMedia[]>(); media.forEach((r) => m.set(r.exercise_id, [...(m.get(r.exercise_id) ?? []), r])); return m }, [media])

  const stats = useMemo(() => {
    const live = (id: string) => (byEx.get(id) ?? []).filter((m) => m.review_status !== 'rejected')
    return {
      total: active.length,
      img: active.filter((e) => (byEx.get(e.id) ?? []).some((m) => m.review_status === 'approved' && m.media_type === 'image')).length,
      gif: active.filter((e) => (byEx.get(e.id) ?? []).some((m) => m.review_status === 'approved' && m.media_type === 'gif')).length,
      vid: active.filter((e) => e.video_url || e.video_path || (byEx.get(e.id) ?? []).some((m) => m.review_status === 'approved' && m.media_type === 'video')).length,
      none: active.filter((e) => !live(e.id).length && !e.video_url && !e.video_path).length,
      pending: media.filter((m) => m.review_status === 'pending').length,
      rejected: media.filter((m) => m.review_status === 'rejected').length,
      cc0: media.filter((m) => licenseOf(m).startsWith('CC0')).length,
      ccby: media.filter((m) => licenseOf(m).startsWith('CC BY')).length,
      temp: media.filter((m) => m.is_temporary).length,
    }
  }, [active, byEx, media])

  const groups = useMemo(() => Array.from(new Set(exercises.map((e) => e.muscle_group))).sort(), [exercises])
  const list = useMemo(() => {
    const t = norm(q.trim())
    return active.filter((e) => {
      const ms = byEx.get(e.id) ?? []
      if (group !== 'all' && e.muscle_group !== group) return false
      if (t && !norm(e.name).includes(t)) return false
      if (status === 'none') return !ms.filter((m) => m.review_status !== 'rejected').length && !e.video_url && !e.video_path
      if (status === 'all') return true
      return ms.some((m) => m.review_status === status)
    })
  }, [active, byEx, q, group, status])

  function flash(t: 'ok' | 'erro', s: string) { setMsg({ t, s }); setTimeout(() => setMsg(null), 5000) }

  async function setReview(ids: string[], review_status: ExMedia['review_status']) {
    if (!ids.length) return
    setBusy(true)
    const { error } = await supabase.from('exercise_media').update({ review_status }).in('id', ids)
    setBusy(false)
    if (error) return flash('erro', 'Não foi possível atualizar: ' + error.message)
    await reload(); flash('ok', review_status === 'approved' ? `${ids.length} mídia(s) aprovada(s).` : review_status === 'rejected' ? 'Mídia rejeitada.' : 'Mídia atualizada.')
  }

  async function approveAllPending() {
    const ids = media.filter((m) => m.review_status === 'pending').map((m) => m.id)
    if (!ids.length) return
    if (!confirm(`Aprovar ${ids.length} ilustrações provisórias de uma vez?\n\nElas passam a aparecer para os alunos, com o aviso "Ilustração provisória". Você pode rejeitar qualquer uma depois.`)) return
    await setReview(ids, 'approved')
  }

  async function removeAssoc(m: ExMedia) {
    if (!confirm('Excluir esta associação? O exercício continua cadastrado.')) return
    setBusy(true)
    const { error } = await supabase.from('exercise_media').delete().eq('id', m.id)
    if (error) { setBusy(false); return flash('erro', 'Não foi possível excluir: ' + error.message) }
    // o arquivo só sai do Storage se nenhum outro registro o usa
    if (m.storage_path && !media.some((x) => x.id !== m.id && x.storage_path === m.storage_path)) await supabase.storage.from('exercise-images').remove([m.storage_path])
    setBusy(false); await reload(); flash('ok', 'Associação excluída.')
  }

  async function sendOwn(e: React.FormEvent) {
    e.preventDefault()
    if (!own || !file || !session) return
    setOwnErr('')
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return setOwnErr('Envie uma imagem JPG, PNG, WebP ou GIF.')
    if (file.size > 10 * 1024 * 1024) return setOwnErr('O arquivo passa de 10 MB. Reduza o tamanho.')
    setBusy(true)
    const ext = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1]
    const path = `${own.id}/${crypto.randomUUID()}.${ext}`
    const up = await supabase.storage.from('exercise-images').upload(path, file, { contentType: file.type })
    if (up.error) { setBusy(false); return setOwnErr('Não foi possível enviar: ' + up.error.message) }
    const primary = role === 'primary' || role === 'start'
    if (primary) await supabase.from('exercise_media').update({ is_primary: false }).eq('exercise_id', own.id).eq('is_temporary', false)
    const { error } = await supabase.from('exercise_media').insert({
      exercise_id: own.id, organization_id: session.orgId, media_type: file.type === 'image/gif' ? 'gif' : 'image', role, storage_path: path,
      source_name: 'CONQUER', source_ref: crypto.randomUUID(), author: session.name || 'CONQUER', license_name: 'Material próprio da CONQUER',
      attribution_text: 'Foto/gravação própria da CONQUER FITNESS.', commercial_use_allowed: true, modification_allowed: true,
      review_status: 'approved', is_primary: primary, is_temporary: false, sort_order: role === 'end' ? 1 : 0, created_by: session.userId,
    })
    if (error) { await supabase.storage.from('exercise-images').remove([path]); setBusy(false); return setOwnErr('Não foi possível registrar: ' + error.message) }
    setBusy(false); setOwn(null); setFile(null); await reload()
    flash('ok', 'Mídia própria cadastrada. As ilustrações provisórias deste exercício deixam de aparecer para os alunos.')
  }

  const Stat = ({ n, l }: { n: number; l: string }) => <div className="rounded-xl bg-[var(--graphite)] border border-[var(--gray-dark)] px-4 py-3"><div className="text-xl font-bold text-[var(--gold)]">{n}</div><div className="text-[11px] text-[var(--gray-text)] leading-tight">{l}</div></div>

  return (
    <div>
      <PageHeader icon={ImageIcon} title="Biblioteca Visual" subtitle="Mídias provisórias dos exercícios" action={<Link href="/admin/exercicios" className="inline-flex items-center gap-2 text-sm text-[var(--gray-text)] hover:text-[var(--gold)]"><ArrowLeft className="w-4 h-4" /> Voltar aos exercícios</Link>} />
      {ready && !enabled && <div className="mb-4"><Notice type="info">A biblioteca visual será ativada depois que a migration 017 for executada no Supabase.</Notice></div>}
      {msg && <div className="mb-4"><Notice type={msg.t}>{msg.s}</Notice></div>}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
        <Stat n={stats.total} l="Exercícios ativos" /><Stat n={stats.img} l="Com imagem aprovada" /><Stat n={stats.gif} l="Com GIF" /><Stat n={stats.vid} l="Com vídeo" /><Stat n={stats.none} l="Sem mídia" />
        <Stat n={stats.pending} l="Aguardando aprovação" /><Stat n={stats.rejected} l="Rejeitadas" /><Stat n={stats.cc0} l="Licença CC0" /><Stat n={stats.ccby} l="Licença CC BY" /><Stat n={stats.temp} l="Provisórias" />
      </div>

      <div className="rounded-xl border border-[var(--gold)]/30 bg-[var(--gold)]/5 p-4 mb-6 text-sm text-[var(--gray-text)]">
        <p><strong className="text-[var(--gold)]">Como funciona:</strong> as ilustrações provisórias (CC0, domínio público) entram como <em>aguardando aprovação</em> e só aparecem para os alunos depois de aprovadas. Quando você enviar a foto própria de um exercício, ela passa a ser exibida no lugar da provisória, sem mexer no cadastro. Vídeos próprios continuam em <strong>Exercícios → Editar</strong>.</p>
        <p className="mt-2 text-xs">As ilustrações são geradas por IA e podem ter erros de execução ou de equipamento. Revise antes de aprovar.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-3 mb-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar exercício..." className={inputCls + ' lg:flex-1'} />
        <select value={group} onChange={(e) => setGroup(e.target.value)} className={inputCls + ' lg:w-48'}><option value="all">Todos os grupos</option>{groups.map((g) => <option key={g}>{g}</option>)}</select>
        <select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className={inputCls + ' lg:w-52'}>
          <option value="all">Todos</option><option value="pending">Aguardando aprovação</option><option value="approved">Aprovadas</option><option value="rejected">Rejeitadas</option><option value="none">Sem mídia</option>
        </select>
        <Button type="button" onClick={approveAllPending} disabled={busy || !stats.pending}><Check className="w-4 h-4" /> Aprovar todas ({stats.pending})</Button>
      </div>
      <p className="text-xs text-[var(--gray-text)] mb-4">{list.length} {list.length === 1 ? 'exercício' : 'exercícios'}</p>

      {loading || !ready ? <Empty>Carregando...</Empty> : list.length === 0 ? <Empty>Nenhum exercício com esse filtro.</Empty> : (
        <div className="space-y-3">
          {list.map((e) => {
            const ms = [...(byEx.get(e.id) ?? [])].sort((a, b) => a.sort_order - b.sort_order)
            return (
              <Card key={e.id} className="!p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div><div className="font-medium">{e.name}</div><div className="text-xs text-[var(--gray-text)]">{e.muscle_group} · {e.equipment || 'sem equipamento'}</div></div>
                  <Button type="button" size="sm" variant="secondary" onClick={() => { setOwn(e); setFile(null); setRole('primary'); setOwnErr('') }}><Upload className="w-3.5 h-3.5" /> Enviar mídia própria</Button>
                </div>
                {ms.length === 0 ? <p className="text-xs text-[var(--gray-text)]">Sem mídia. Os alunos veem “Demonstração visual em preparação.”</p> : (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {ms.map((m) => (
                      <div key={m.id} className="rounded-lg border border-[var(--gray-dark)] overflow-hidden bg-[var(--black)]">
                        <button type="button" onClick={() => setPreview({ m, name: e.name })} className="relative block w-full aspect-[4/3]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={mediaSrc(m)} alt={`${ROLE_LABEL[m.role]} — ${e.name}`} loading="lazy" className="absolute inset-0 w-full h-full object-contain" />
                        </button>
                        <div className="p-2 space-y-2">
                          <div className="flex flex-wrap gap-1 text-[10px]">
                            <span className={`px-1.5 py-0.5 rounded-full ${STATUS_CLS[m.review_status]}`}>{STATUS_LABEL[m.review_status]}</span>
                            <span className="px-1.5 py-0.5 rounded-full bg-[var(--gray-dark)] text-[var(--gray-text)]">{ROLE_LABEL[m.role]}</span>
                            {m.is_temporary && <span className="px-1.5 py-0.5 rounded-full bg-[var(--gold)]/15 text-[var(--gold)]">Provisória</span>}
                            {m.license_name && <span className="px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300">{m.license_name}</span>}
                          </div>
                          <div className="flex items-center gap-1">
                            {m.review_status !== 'approved' && <button type="button" disabled={busy} title="Aprovar" onClick={() => setReview([m.id], 'approved')} className="p-1.5 rounded-md text-[var(--success)] hover:bg-[var(--gray-dark)]"><Check className="w-4 h-4" /></button>}
                            {m.review_status !== 'rejected' && <button type="button" disabled={busy} title="Rejeitar" onClick={() => setReview([m.id], 'rejected')} className="p-1.5 rounded-md text-red-400 hover:bg-[var(--gray-dark)]"><X className="w-4 h-4" /></button>}
                            <button type="button" title="Ver procedência e licença" onClick={() => setProv(m)} className="p-1.5 rounded-md text-[var(--gray-text)] hover:text-[var(--gold)] hover:bg-[var(--gray-dark)]"><Info className="w-4 h-4" /></button>
                            <button type="button" disabled={busy} title="Excluir associação" onClick={() => removeAssoc(m)} className="p-1.5 rounded-md text-[var(--gray-text)] hover:text-red-400 hover:bg-[var(--gray-dark)] ml-auto"><Trash2 className="w-4 h-4" /></button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.name ?? ''} wide>
        {preview && (/* eslint-disable-next-line @next/next/no-img-element */ <img src={mediaSrc(preview.m)} alt={preview.name} className="w-full max-h-[70vh] object-contain rounded-xl bg-black" />)}
      </Modal>

      <Modal open={!!prov} onClose={() => setProv(null)} title="Procedência e licença">
        {prov && (
          <dl className="text-sm space-y-3">
            {([['Fonte', prov.source_name], ['Autor', prov.author], ['Licença', prov.license_name], ['Crédito', prov.attribution_text], ['Uso comercial', prov.commercial_use_allowed ? 'Permitido' : 'Não permitido'], ['Modificação', prov.modification_allowed ? 'Permitida' : 'Não permitida'], ['Tipo', prov.is_temporary ? 'Provisória, a ser substituída por mídia própria' : 'Mídia própria'], ['Importada em', new Date(prov.imported_at).toLocaleDateString('pt-BR')]] as const).filter(([, v]) => v).map(([k, v]) => (
              <div key={k}><dt className="text-xs uppercase tracking-wider text-[var(--gold)]">{k}</dt><dd className="text-[var(--gray-text)]">{v}</dd></div>
            ))}
            <div className="flex flex-wrap gap-4 pt-2">
              {prov.source_url && <a href={prov.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--gold)] hover:underline"><Eye className="w-4 h-4" /> Ver origem</a>}
              {prov.license_url && <a href={prov.license_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--gold)] hover:underline"><Eye className="w-4 h-4" /> Ver licença</a>}
            </div>
          </dl>
        )}
      </Modal>

      <Modal open={!!own} onClose={() => setOwn(null)} title={own ? `Mídia própria: ${own.name}` : ''}>
        <form onSubmit={sendOwn} className="space-y-4">
          <Field label="Foto ou GIF" hint="JPG, PNG, WebP ou GIF, até 10 MB. Use apenas material seu."><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className={inputCls} required /></Field>
          <Field label="O que é esta imagem?"><select value={role} onChange={(e) => setRole(e.target.value as ExMedia['role'])} className={inputCls}><option value="primary">Imagem principal</option><option value="start">Posição inicial</option><option value="end">Posição final</option><option value="demonstration">Demonstração (GIF)</option><option value="equipment">Equipamento</option></select></Field>
          <p className="text-xs text-[var(--gray-text)]">Ao enviar uma mídia própria, ela é aprovada na hora e passa a aparecer no lugar das ilustrações provisórias deste exercício. As provisórias ficam guardadas.</p>
          {ownErr && <Notice type="erro">{ownErr}</Notice>}
          <div className="flex justify-end gap-3"><Button type="button" variant="ghost" onClick={() => setOwn(null)}>Cancelar</Button><Button type="submit" disabled={busy || !file}>{busy ? 'Enviando...' : 'Enviar'}</Button></div>
        </form>
      </Modal>
    </div>
  )
}
