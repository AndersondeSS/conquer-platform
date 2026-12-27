'use client'

import { useState } from 'react'
import { Logo } from '@/components/shared/logo'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Field, Notice, inputCls } from '@/components/ui/form'

export default function RegistroPage() {
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ type: 'ok' | 'erro'; text: string } | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMsg(null)
    const f = new FormData(e.currentTarget)
    const password = String(f.get('password'))
    if (password.length < 8) return setMsg({ type: 'erro', text: 'A senha precisa ter pelo menos 8 caracteres.' })
    setLoading(true)
    const { error } = await createClient().auth.signUp({
      email: String(f.get('email')).trim(),
      password,
      options: {
        data: { full_name: String(f.get('name')).trim() },
        emailRedirectTo: `${location.origin}/auth/callback?next=/login`,
      },
    })
    setLoading(false)
    if (error) return setMsg({ type: 'erro', text: error.message.includes('registered') ? 'Este e-mail já está cadastrado.' : 'Não foi possível criar a conta. Tente novamente.' })
    setMsg({ type: 'ok', text: 'Conta criada! Enviamos um e-mail de confirmação. Confirme e depois faça login.' })
  }

  return (
    <div className="min-h-screen bg-[var(--black)] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="font-[family-name:var(--font-heading)] text-3xl font-bold"><Logo className="text-3xl" /></h1>
          <p className="text-[var(--gray-text)] text-sm mt-2">Crie sua conta de aluno</p>
        </div>
        <div className="bg-[var(--graphite)] border border-[var(--gray-dark)] rounded-2xl p-8">
          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="Nome completo"><input name="name" required placeholder="Seu nome" className={inputCls} /></Field>
            <Field label="E-mail" hint="Use o mesmo e-mail informado ao seu personal para ver seus treinos."><input name="email" type="email" required placeholder="seu@email.com" className={inputCls} /></Field>
            <Field label="Senha"><input name="password" type="password" required minLength={8} placeholder="Mínimo 8 caracteres" className={inputCls} /></Field>
            {msg && <Notice type={msg.type}>{msg.text}</Notice>}
            <button disabled={loading} className="w-full bg-[var(--gold)] hover:bg-[var(--gold-light)] text-black font-semibold py-3 rounded-lg transition-colors disabled:opacity-50">
              {loading ? 'Criando...' : 'Criar Conta'}
            </button>
          </form>
          <p className="text-center text-sm text-[var(--gray-text)] mt-6">
            Já tem uma conta? <Link href="/login" className="text-[var(--gold)] hover:underline">Entrar</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
