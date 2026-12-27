'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { FileText, Trash2, Upload } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Notice, Empty, inputCls } from '@/components/ui/form'
import { useSupabase } from '@/lib/use-session'
import { dateBR } from '@/lib/format'
import { safeName, signedMap } from '@/lib/storage'

const CATS: Record<string, string> = { alimentar: 'Plano alimentar', exames: 'Exames médicos', planner: 'Planners', diversos: 'Arquivos diversos' }
type FileRow = { id: string; category: string; name: string; path: string; created_at: string }

/** Arquivos trocados entre aluno e personal (planos alimentares, exames, planners...) */
export function FilesPanel({ studentId, uploaderId }: { studentId: string; uploaderId?: string }) {
  const supabase = useSupabase()
  const [rows, setRows] = useState<FileRow[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [cat, setCat] = useState('alimentar')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const ref = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    const { data } = await supabase.from('student_files').select('id, category, name, path, created_at').eq('student_id', studentId).order('created_at', { ascending: false })
    const r = (data as FileRow[]) ?? []
    setRows(r)
    setUrls(await signedMap(supabase, 'student-files', r.map((x) => x.path)))
  }, [supabase, studentId])
  useEffect(() => { load() }, [load])

  async function send(files: FileList | null) {
    if (!files?.length) return
    setBusy(true); setMsg('')
    for (const file of Array.from(files)) {
      if (file.size > 15 * 1024 * 1024) { setMsg(`"${file.name}" passa de 15 MB.`); continue }
      const path = `${studentId}/${Date.now()}-${safeName(file.name)}`
      const up = await supabase.storage.from('student-files').upload(path, file, { contentType: file.type || undefined })
      if (up.error) { setMsg('Não foi possível enviar o arquivo.'); continue }
      await supabase.from('student_files').insert({ student_id: studentId, category: cat, name: file.name, path, uploaded_by: uploaderId ?? null })
    }
    setBusy(false)
    if (ref.current) ref.current.value = ''
    load()
  }
  async function del(r: FileRow) {
    if (!confirm(`Excluir "${r.name}"?`)) return
    await supabase.storage.from('student-files').remove([r.path])
    await supabase.from('student_files').delete().eq('id', r.id)
    load()
  }

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <select value={cat} onChange={(e) => setCat(e.target.value)} className={inputCls + ' sm:w-56'}>{Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <input ref={ref} type="file" multiple hidden onChange={(e) => send(e.target.files)} />
          <button disabled={busy} onClick={() => ref.current?.click()} className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold uppercase tracking-wider disabled:opacity-50"><Upload className="w-4 h-4" />{busy ? 'Enviando...' : 'Adicionar arquivos'}</button>
        </div>
        {msg && <div className="mt-3"><Notice type="erro">{msg}</Notice></div>}
      </Card>
      {rows.length === 0 ? <Empty>Nenhum arquivo enviado ainda.</Empty> : Object.entries(CATS).map(([k, label]) => {
        const list = rows.filter((r) => r.category === k)
        if (!list.length) return null
        return (
          <div key={k}>
            <h3 className="text-sm font-semibold text-[var(--gold)] mb-2">{label}</h3>
            <div className="space-y-2">{list.map((r) => (
              <div key={r.id} className="flex items-center gap-3 p-3 rounded-lg bg-[var(--graphite)] border border-[var(--gray-dark)]">
                <FileText className="w-5 h-5 text-[var(--gold)] shrink-0" />
                <div className="min-w-0 flex-1"><p className="text-sm truncate">{r.name}</p><p className="text-xs text-[var(--gray-text)]">{dateBR(r.created_at)}</p></div>
                {urls[r.path] && <a href={urls[r.path]} target="_blank" rel="noreferrer" className="text-xs text-[var(--gold)] hover:underline">Abrir</a>}
                <button onClick={() => del(r)} className="text-red-400 hover:text-red-300" aria-label="Excluir"><Trash2 className="w-4 h-4" /></button>
              </div>))}</div>
          </div>)
      })}
    </div>
  )
}
