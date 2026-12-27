'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Notice, Empty, inputCls } from '@/components/ui/form'
import { useSupabase } from '@/lib/use-session'
import { dateBR, todayISO } from '@/lib/format'
import { safeName, signedMap } from '@/lib/storage'

type Photo = { id: string; path: string; taken_on: string; note: string | null }

/** Fotos de progresso do aluno (aluno envia; personal acompanha) */
export function PhotosPanel({ studentId, title = 'Envie uma foto para o seu professor acompanhar seu progresso' }: { studentId: string; title?: string }) {
  const supabase = useSupabase()
  const [rows, setRows] = useState<Photo[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [note, setNote] = useState('')
  const ref = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    const { data } = await supabase.from('progress_photos').select('id, path, taken_on, note').eq('student_id', studentId).order('taken_on', { ascending: false }).order('created_at', { ascending: false })
    const r = (data as Photo[]) ?? []
    setRows(r)
    setUrls(await signedMap(supabase, 'progress-photos', r.map((x) => x.path)))
  }, [supabase, studentId])
  useEffect(() => { load() }, [load])

  async function send(files: FileList | null) {
    if (!files?.length) return
    setBusy(true); setMsg('')
    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) { setMsg('Foto acima de 10 MB. Envie uma menor.'); continue }
      const path = `${studentId}/${Date.now()}-${safeName(file.name)}`
      const up = await supabase.storage.from('progress-photos').upload(path, file, { contentType: file.type })
      if (up.error) { setMsg('Não foi possível enviar a foto.'); continue }
      await supabase.from('progress_photos').insert({ student_id: studentId, path, taken_on: todayISO(), note: note.trim() || null })
    }
    setNote(''); setBusy(false)
    if (ref.current) ref.current.value = ''
    load()
  }
  async function del(p: Photo) {
    if (!confirm('Excluir esta foto?')) return
    await supabase.storage.from('progress-photos').remove([p.path])
    await supabase.from('progress_photos').delete().eq('id', p.id)
    load()
  }

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-col items-center text-center gap-3">
          <Camera className="w-8 h-8 text-[var(--gold)]" />
          <p className="text-sm">{title}</p>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Observação (opcional): frente, lado, costas..." className={inputCls + ' max-w-md'} />
          <input ref={ref} type="file" accept="image/*" multiple hidden onChange={(e) => send(e.target.files)} />
          <button disabled={busy} onClick={() => ref.current?.click()} className="px-6 py-3 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold uppercase tracking-wider disabled:opacity-50">{busy ? 'Enviando...' : 'Enviar foto'}</button>
          {msg && <Notice type="erro">{msg}</Notice>}
        </div>
      </Card>
      {rows.length === 0 ? <Empty>Nenhuma foto enviada ainda.</Empty> : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {rows.map((p) => (
            <div key={p.id} className="relative rounded-xl overflow-hidden border border-[var(--gray-dark)] bg-[var(--graphite)]">
              {urls[p.path] ? <a href={urls[p.path]} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={urls[p.path]} alt="Foto de progresso" className="w-full aspect-[3/4] object-cover" /></a> : <div className="aspect-[3/4]" />}
              <div className="p-2 text-xs text-[var(--gray-text)]">{dateBR(p.taken_on)}{p.note ? ` · ${p.note}` : ''}</div>
              <button onClick={() => del(p)} className="absolute top-2 right-2 p-1.5 rounded-md bg-black/70 text-red-400 hover:text-red-300" aria-label="Excluir"><Trash2 className="w-4 h-4" /></button>
            </div>))}
        </div>)}
    </div>
  )
}
