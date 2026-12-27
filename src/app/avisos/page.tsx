'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, ArrowLeft } from 'lucide-react'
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
  useEffect(() => {
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return router.replace('/login')
      const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
      if (p && p.role !== 'student') setBack('/admin')
      const { data } = await supabase.from('push_messages').select('id, title, body, audience, created_at').order('created_at', { ascending: false }).limit(30)
      setItems((data ?? []) as Aviso[])
    })()
  }, [supabase, router])
  return (
    <div className="min-h-screen bg-[var(--black)] text-[var(--white)]">
      <div className="max-w-xl mx-auto p-5">
        <div className="flex items-center justify-between mb-6">
          <Link href={back} className="inline-flex items-center gap-2 text-sm text-[var(--gray-text)] hover:text-[var(--gold)]"><ArrowLeft className="w-4 h-4" /> Voltar</Link>
          <Logo className="text-inherit text-sm" />
        </div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] mb-5 flex items-center gap-2"><Bell className="w-6 h-6 text-[var(--gold)]" /> Avisos</h1>
        {items === null && <p className="text-sm text-[var(--gray-text)]">Carregando...</p>}
        {items?.length === 0 && <p className="text-sm text-[var(--gray-text)]">Nenhum aviso por enquanto.</p>}
        <div className="space-y-3">
          {items?.map((a) => (
            <div key={a.id} className="p-4 rounded-xl bg-[var(--graphite)] border border-[var(--gray-dark)]">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold">{a.title}</p>
                <span className="text-xs text-[var(--gray-text)] whitespace-nowrap">{fmt(a.created_at)}</span>
              </div>
              <p className="text-sm text-[var(--gray-text)] mt-1 whitespace-pre-wrap">{a.body}</p>
              {a.audience === 'me' && <p className="text-xs text-[var(--gold)] mt-2">Teste enviado só para você</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function AvisosPage() {
  return <Suspense fallback={null}><Lista /></Suspense>
}
