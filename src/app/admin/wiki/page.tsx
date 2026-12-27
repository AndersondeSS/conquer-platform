'use client'

import { useCallback, useEffect, useState } from 'react'
import { Plus, BookOpen, Pencil, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { useSession } from '@/lib/use-session'
import { dateBR, slugify } from '@/lib/format'

type Art = { id: string; title: string; slug: string; content: string; category: string | null; is_published: boolean; created_at: string }
const empty = { title: '', category: '', content: '', is_published: true }

export default function WikiPage() {
  const { session, supabase } = useSession()
  const [rows, setRows] = useState<Art[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState(empty)
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase.from('wiki_articles').select('id, title, slug, content, category, is_published, created_at').order('created_at', { ascending: false })
    setRows((data as Art[]) ?? []); setLoading(false)
  }, [supabase])
  useEffect(() => { load() }, [load])

  function openNew() { setEditing(null); setForm(empty); setErr(''); setOpen(true) }
  function openEdit(r: Art) { setEditing(r.id); setForm({ title: r.title, category: r.category ?? '', content: r.content, is_published: r.is_published }); setErr(''); setOpen(true) }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!session) return
    if (!form.title.trim()) return setErr('Informe o título.')
    setSaving(true); setErr('')
    const payload = { title: form.title.trim(), category: form.category.trim() || null, content: form.content, is_published: form.is_published }
    const { error } = editing
      ? await supabase.from('wiki_articles').update(payload).eq('id', editing)
      : await supabase.from('wiki_articles').insert({ ...payload, slug: `${slugify(form.title)}-${Date.now().toString(36)}`, organization_id: session.orgId, author_id: session.userId })
    setSaving(false)
    if (error) return setErr('Não foi possível salvar: ' + error.message)
    setOpen(false); load()
  }

  async function remove(r: Art) {
    if (!confirm(`Excluir o artigo "${r.title}"?`)) return
    const { error } = await supabase.from('wiki_articles').delete().eq('id', r.id)
    if (error) return alert(error.message)
    load()
  }

  return (
    <div>
      <PageHeader icon={BookOpen} title="Wiki" subtitle="Base de conhecimento: orientações, protocolos e materiais para os alunos" action={<Button onClick={openNew}><Plus className="w-4 h-4" /> Novo Artigo</Button>} />
      {loading ? <Empty>Carregando...</Empty> : rows.length === 0 ? <Empty>Nenhum artigo ainda. Crie o primeiro em "Novo Artigo".</Empty> : (
        <div className="grid md:grid-cols-2 gap-4">
          {rows.map((r) => (
            <Card key={r.id} className="flex flex-col gap-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">{r.title}</h3>
                  <p className="text-xs text-[var(--gray-text)] mt-1">{r.category || 'Sem categoria'} · {dateBR(r.created_at)} · {r.is_published ? 'Publicado' : 'Rascunho'}</p>
                </div>
                <div className="flex shrink-0">
                  <button title="Editar" onClick={() => openEdit(r)} className="p-2 text-[var(--gray-text)] hover:text-[var(--gold)]"><Pencil className="w-4 h-4" /></button>
                  <button title="Excluir" onClick={() => remove(r)} className="p-2 text-[var(--gray-text)] hover:text-red-400"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <p className="text-sm text-[var(--gray-text)] line-clamp-3 whitespace-pre-line">{r.content || 'Sem conteúdo.'}</p>
            </Card>
          ))}
        </div>
      )}
      <Modal wide open={open} onClose={() => setOpen(false)} title={editing ? 'Editar artigo' : 'Novo artigo'}>
        <form onSubmit={save} className="space-y-4">
          <Field label="Título *"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={inputCls} /></Field>
          <Field label="Categoria"><input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Ex.: Nutrição, Treino, Orientações" className={inputCls} /></Field>
          <Field label="Conteúdo"><textarea rows={10} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className={inputCls} /></Field>
          <label className="flex items-center gap-2 text-sm text-[var(--gray-text)]"><input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} /> Publicado (visível aos alunos)</label>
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
