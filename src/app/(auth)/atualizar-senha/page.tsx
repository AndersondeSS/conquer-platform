'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Field, Notice, inputCls } from '@/components/ui/form'

export default function AtualizarSenhaPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ type: 'ok' | 'erro'; text: string } | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const p1 = String(f.get('p1'))
    if (p1.length < 8) return setMsg({ type: 'erro', text: 'A senha precisa ter pelo menos 8 caracteres.' })
    if (p1 !== String(f.get('p2'))) return setMsg({ type: 'erro', text: 'As senhas não conferem.' })
    setLoading(true)
    const { error } = await createClient().auth.updateUser({ password: p1 })
    setLoading(false)
    if (error) return setMsg({ type: 'erro', text: 'Link expirado. Peça um novo em "Esqueceu a senha?".' })
    setMsg({ type: 'ok', text: 'Senha alterada! Redirecionando...' })
    setTimeout(() => router.replace('/admin'), 1200)
  }

  return (
    <div className="min-h-screen bg-[var(--black)] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[var(--graphite)] border border-[var(--gray-dark)] rounded-2xl p-8">
        <h1 className="font-[family-name:var(--font-heading)] text-xl font-bold mb-6">Nova senha</h1>
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Nova senha"><input name="p1" type="password" required className={inputCls} /></Field>
          <Field label="Repita a nova senha"><input name="p2" type="password" required className={inputCls} /></Field>
          {msg && <Notice type={msg.type}>{msg.text}</Notice>}
          <button disabled={loading} className="w-full bg-[var(--gold)] text-black font-semibold py-3 rounded-lg disabled:opacity-50">{loading ? 'Salvando...' : 'Salvar nova senha'}</button>
        </form>
      </div>
    </div>
  )
}
