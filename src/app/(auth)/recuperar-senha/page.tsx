'use client'

import { useState } from 'react'
import { Logo } from '@/components/shared/logo'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Field, Notice, inputCls } from '@/components/ui/form'

export default function RecuperarSenhaPage() {
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState<{ type: 'ok' | 'erro'; text: string } | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setMsg(null)
    const email = String(new FormData(e.currentTarget).get('email')).trim()
    const { error } = await createClient().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=/atualizar-senha` })
    setLoading(false)
    if (error) return setMsg({ type: 'erro', text: 'Não foi possível enviar agora. Aguarde um minuto e tente de novo.' })
    setMsg({ type: 'ok', text: 'Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.' })
  }

  return (
    <div className="min-h-screen bg-[var(--black)] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="font-[family-name:var(--font-heading)] text-3xl font-bold"><Logo className="text-3xl" /></h1>
          <p className="text-[var(--gray-text)] text-sm mt-2">Recuperar senha</p>
        </div>
        <div className="bg-[var(--graphite)] border border-[var(--gray-dark)] rounded-2xl p-8">
          <p className="text-sm text-[var(--gray-text)] mb-6">Digite seu e-mail e enviaremos um link para redefinir sua senha.</p>
          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="E-mail"><input name="email" type="email" required placeholder="seu@email.com" className={inputCls} /></Field>
            {msg && <Notice type={msg.type}>{msg.text}</Notice>}
            <button disabled={loading} className="w-full bg-[var(--gold)] hover:bg-[var(--gold-light)] text-black font-semibold py-3 rounded-lg transition-colors disabled:opacity-50">
              {loading ? 'Enviando...' : 'Enviar Link de Recuperação'}
            </button>
          </form>
          <p className="text-center text-sm text-[var(--gray-text)] mt-6"><Link href="/login" className="text-[var(--gold)] hover:underline">Voltar ao login</Link></p>
        </div>
      </div>
    </div>
  )
}
