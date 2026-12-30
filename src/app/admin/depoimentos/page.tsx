'use client'

import { useCallback, useEffect, useState } from 'react'
import { Star, Check, X, Trash2, Undo2, Loader2 } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Stars } from '@/components/site/stars'
import { useSupabase } from '@/lib/use-session'
import { moderarDepoimento } from './actions'

type Row = { id: string; author_name: string; rating: number; comment: string; source: string; status: 'pending' | 'approved' | 'rejected'; created_at: string }
const TABS = [['pending', 'Pendentes'], ['approved', 'Publicados'], ['rejected', 'Recusados']] as const

export default function DepoimentosPage() {
  const supabase = useSupabase()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [tab, setTab] = useState<Row['status']>('pending')
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [confirmDel, setConfirmDel] = useState('')

  const load = useCallback(async () => {
    const { data } = await supabase.from('site_reviews').select('id, author_name, rating, comment, source, status, created_at').order('created_at', { ascending: false })
    setRows((data ?? []) as Row[])
  }, [supabase])
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { load() }, [load])

  async function agir(id: string, acao: Parameters<typeof moderarDepoimento>[1]) {
    setBusy(id); setErr(''); setConfirmDel('')
    const r = await moderarDepoimento(id, acao)
    setBusy('')
    if (!r.ok) return setErr(r.error)
    await load()
  }
  const list = (rows ?? []).filter((r) => r.status === tab)
  const count = (s: Row['status']) => (rows ?? []).filter((r) => r.status === s).length
  const fmt = (iso: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Manaus', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso))

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3"><Star className="w-6 h-6 text-[var(--gold)]" /> Depoimentos</h1>
        <p className="text-sm text-[var(--gray-text)] mt-1">Avaliações enviadas pelo site. Só aparecem na página inicial as que você aprovar.</p>
      </div>
      <div className="flex gap-2 flex-wrap mb-5">
        {TABS.map(([k, l]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`px-4 py-2 rounded-full border text-xs font-semibold uppercase tracking-wider ${tab === k ? 'border-[var(--gold)] text-[var(--gold)]' : 'border-[var(--gray-dark)] text-[var(--gray-text)]'}`}>{l} ({count(k)})</button>
        ))}
      </div>
      {err && <p className="text-sm text-red-400 mb-3">{err}</p>}
      {rows === null && <p className="text-sm text-[var(--gray-text)]">Carregando...</p>}
      {rows && list.length === 0 && <Card><p className="text-sm text-[var(--gray-text)]">Nenhum depoimento nesta lista.</p></Card>}
      <div className="space-y-3">
        {list.map((r) => (
          <Card key={r.id}>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <p className="font-semibold">{r.author_name} {r.source === 'aluno' && <span className="ml-2 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--gold)] text-black">Aluno</span>}</p>
                <div className="flex items-center gap-2 mt-1"><Stars value={r.rating} /><span className="text-xs text-[var(--gray-text)]">{fmt(r.created_at)}</span></div>
              </div>
              <div className="flex gap-2 flex-wrap">
                {busy === r.id && <Loader2 className="w-4 h-4 animate-spin text-[var(--gold)] self-center" />}
                {r.status !== 'approved' && <button type="button" disabled={!!busy} onClick={() => agir(r.id, 'approved')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--gold)] text-black text-xs font-semibold uppercase tracking-wider disabled:opacity-50"><Check className="w-3.5 h-3.5" /> Publicar</button>}
                {r.status === 'pending' && <button type="button" disabled={!!busy} onClick={() => agir(r.id, 'rejected')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--gray-dark)] text-xs font-semibold uppercase tracking-wider disabled:opacity-50"><X className="w-3.5 h-3.5" /> Recusar</button>}
                {r.status === 'approved' && <button type="button" disabled={!!busy} onClick={() => agir(r.id, 'pending')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--gray-dark)] text-xs font-semibold uppercase tracking-wider disabled:opacity-50"><Undo2 className="w-3.5 h-3.5" /> Tirar do site</button>}
                {confirmDel === r.id
                  ? <button type="button" disabled={!!busy} onClick={() => agir(r.id, 'delete')} className="px-4 py-2 rounded-full bg-red-500 text-white text-xs font-semibold uppercase tracking-wider">Confirmar exclusão</button>
                  : <button type="button" disabled={!!busy} onClick={() => setConfirmDel(r.id)} aria-label="Excluir" className="p-2 rounded-full text-[var(--gray-text)] hover:text-red-400"><Trash2 className="w-4 h-4" /></button>}
              </div>
            </div>
            <p className="text-sm text-[var(--gray-text)] mt-3 whitespace-pre-wrap break-words">{r.comment}</p>
          </Card>
        ))}
      </div>
    </div>
  )
}
