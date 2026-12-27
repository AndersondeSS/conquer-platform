'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, ArrowLeft, Trash2, Check } from 'lucide-react'
import { Logo } from '@/components/shared/logo'
import { useSupabase } from '@/lib/use-session'

type Aviso = { id: string; title: string; body: string; audience: string; created_at: string }

function fmt(iso: string) {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Manaus', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
}

function Lista() {
  const supabase = useSupabase()
  const router = useRouter()
  const [items, setItems] = useState<Aviso[] | null>(null)
  const [back, setBack] = useState('/aluno')
  const [staff, setStaff] = useState(false)
  const [uid, setUid] = useState('')
  const [pick, setPick] = useState<Set<string>>(new Set())
  const [selecting, setSelecting] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return router.replace('/login')
    setUid(user.id)
    const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
    if (p && p.role !== 'student') { setBack('/admin'); setStaff(true) }
    const [{ data }, { data: hid }] = await Promise.all([
      supabase.from('push_messages').select('id, title, body, audience, created_at').order('created_at', { ascending: false }).limit(50),
      supabase.from('push_message_hidden').select('message_id'),
    ])
    const hidden = new Set((hid ?? []).map((h: { message_id: string }) => h.message_id))
    setItems(((data ?? []) as Aviso[]).filter((a) => !hidden.has(a.id)))
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (id: string) => setPick((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const stop = () => { setSelecting(false); setPick(new Set()); setConfirm(false); setErr('') }

  async function apagar() {
    setBusy(true); setErr('')
    const ids = [...pick]
    const r = staff
      ? await supabase.from('push_messages').delete().in('id', ids)
      : await supabase.from('push_message_hidden').upsert(ids.map((message_id) => ({ user_id: uid, message_id })), { onConflict: 'user_id,message_id' })
    setBusy(false)
    if (r.error) return setErr('Não foi possível apagar: ' + r.error.message)
    setItems((l) => (l ?? []).filter((a) => !pick.has(a.id)))
    stop()
  }

  const all = items && items.length > 0 && pick.size === items.length
  return (
    <div className="min-h-screen bg-[var(--black)] text-[var(--white)]">
      <div className="max-w-xl mx-auto p-5 pb-28">
        <div className="flex items-center justify-between mb-6">
          <Link href={back} className="inline-flex items-center gap-2 text-sm text-[var(--gray-text)] hover:text-[var(--gold)]"><ArrowLeft className="w-4 h-4" /> Voltar</Link>
          <Logo className="text-inherit text-sm" />
        </div>
        <div className="flex items-center justify-between gap-3 mb-5">
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-2"><Bell className="w-6 h-6 text-[var(--gold)]" /> Avisos</h1>
          {items && items.length > 0 && (selecting
            ? <button type="button" onClick={stop} className="text-sm text-[var(--gold)]">Cancelar</button>
            : <button type="button" onClick={() => setSelecting(true)} className="text-sm px-4 py-1.5 rounded-full border border-[var(--gray-dark)] hover:border-[var(--gold)]">Selecionar</button>)}
        </div>
        {selecting && items && items.length > 0 && (
          <button type="button" onClick={() => setPick(all ? new Set() : new Set(items.map((a) => a.id)))} className="text-xs text-[var(--gray-text)] mb-3 underline">{all ? 'Desmarcar todos' : 'Marcar todos'}</button>
        )}
        {items === null && <p className="text-sm text-[var(--gray-text)]">Carregando...</p>}
        {items?.length === 0 && <p className="text-sm text-[var(--gray-text)]">Nenhum aviso por enquanto.</p>}
        <div className="space-y-3">
          {items?.map((a) => {
            const on = pick.has(a.id)
            return (
              <div key={a.id} onClick={selecting ? () => toggle(a.id) : undefined} className={`p-4 rounded-xl bg-[var(--graphite)] border flex gap-3 ${on ? 'border-[var(--gold)]' : 'border-[var(--gray-dark)]'} ${selecting ? 'cursor-pointer' : ''}`}>
                {selecting && <span className={`mt-0.5 w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center ${on ? 'bg-[var(--gold)] border-[var(--gold)] text-black' : 'border-[var(--gray-text)]'}`}>{on && <Check className="w-3 h-3" />}</span>}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold">{a.title}</p>
                    <span className="text-xs text-[var(--gray-text)] whitespace-nowrap">{fmt(a.created_at)}</span>
                  </div>
                  <p className="text-sm text-[var(--gray-text)] mt-1 whitespace-pre-wrap break-words">{a.body}</p>
                  {a.audience === 'me' && <p className="text-xs text-[var(--gold)] mt-2">Teste enviado só para você</p>}
                </div>
              </div>
            )
          })}
        </div>
      </div>
      {selecting && (
        <div className="fixed bottom-0 inset-x-0 p-4 bg-[var(--graphite)] border-t border-[var(--gray-dark)]">
          <div className="max-w-xl mx-auto">
            {err && <p className="text-xs text-red-400 mb-2">{err}</p>}
            {!confirm ? (
              <button type="button" disabled={pick.size === 0} onClick={() => setConfirm(true)} className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-[var(--gold)] text-black text-sm font-semibold disabled:opacity-40"><Trash2 className="w-4 h-4" /> Apagar {pick.size > 0 ? `(${pick.size})` : ''}</button>
            ) : (
              <div>
                <p className="text-sm mb-3">{staff ? `Apagar ${pick.size} aviso(s) para todos? Isso não pode ser desfeito.` : `Apagar ${pick.size} aviso(s) do seu celular?`}</p>
                <div className="flex gap-3">
                  <button type="button" disabled={busy} onClick={apagar} className="flex-1 py-3 rounded-full bg-[var(--gold)] text-black text-sm font-semibold disabled:opacity-50">Sim, apagar</button>
                  <button type="button" onClick={() => setConfirm(false)} className="flex-1 py-3 rounded-full border border-[var(--gray-dark)] text-sm font-semibold">Voltar</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function AvisosPage() {
  return <Suspense fallback={null}><Lista /></Suspense>
}
