'use client'

import { useState } from 'react'
import { User } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Field, Notice, PageHeader, Empty, inputCls } from '@/components/ui/form'
import { useStudent } from '@/lib/use-student'
import { AvatarUpload } from '@/components/shared/avatar'
import { PushSwitch } from '@/components/shared/pwa'

export default function Perfil() {
  const { me, ready, supabase } = useStudent()
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; m: string } | null>(null)
  if (!ready) return <Empty>Carregando...</Empty>

  async function changePass(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const p = String(new FormData(e.currentTarget).get('p'))
    if (p.length < 8) return setMsg({ t: 'erro', m: 'Mínimo de 8 caracteres.' })
    const { error } = await supabase.auth.updateUser({ password: p })
    setMsg(error ? { t: 'erro', m: 'Não foi possível alterar a senha.' } : { t: 'ok', m: 'Senha alterada.' })
    e.currentTarget.reset()
  }
  return (
    <div className="max-w-xl">
      <PageHeader icon={User} title="Meu Perfil" />
      <div className="mb-4"><PushSwitch /></div>
      <Card className="mb-4 space-y-2 text-sm">
        {me && <div className="pb-3 mb-2 border-b border-[var(--gray-dark)]"><AvatarUpload studentId={me.id} path={me.avatar_path} name={me.full_name} /></div>}
        <p><span className="text-[var(--gray-text)]">Nome:</span> {me?.full_name ?? '—'}</p>
        <p><span className="text-[var(--gray-text)]">E-mail:</span> {me?.email ?? '—'}</p>
        <p><span className="text-[var(--gray-text)]">Telefone:</span> {me?.phone ?? '—'}</p>
        <p><span className="text-[var(--gray-text)]">Objetivo:</span> {me?.goal ?? '—'}</p>
        <p><span className="text-[var(--gray-text)]">Plano:</span> {me?.plans?.name ?? '—'}</p>
      </Card>
      <Card>
        <form onSubmit={changePass} className="space-y-4">
          <Field label="Nova senha"><input name="p" type="password" className={inputCls} /></Field>
          {msg && <Notice type={msg.t}>{msg.m}</Notice>}
          <Button type="submit">Alterar senha</Button>
        </form>
      </Card>
    </div>
  )
}
