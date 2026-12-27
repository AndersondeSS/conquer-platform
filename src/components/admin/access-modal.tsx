'use client'

import { useState } from 'react'
import { Check, Copy, MessageCircle } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'

export type Credentials = { name: string; email: string; password: string; phone?: string | null; title?: string }

export const SITE = 'https://conquer-platform.vercel.app'

/** Mensagem de convite para instalar o app (sem senha). */
export const appInviteText = (name: string) => `Olá, ${name.split(' ')[0]}! Instale o app CONQUER FIT no seu celular para ver seus treinos e receber avisos:\n\n${SITE}/instalar\n\nAbra o link, siga os passos na tela e entre com o seu e-mail e senha.`

export async function api(path: string, body: unknown) {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  return { ok: r.ok, data: j as Record<string, string> }
}

export function AccessModal({ c, onClose }: { c: Credentials | null; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  if (!c) return null
  const text = `Olá, ${c.name.split(' ')[0]}! Seu acesso ao sistema CONQUER FIT foi criado.\n\nEndereço: ${SITE}/login\nE-mail: ${c.email}\nSenha temporária: ${c.password}\n\nAo entrar, troque a senha em "Meu Perfil".\n\nPara instalar como aplicativo no celular: ${SITE}/instalar`
  const wa = c.phone ? `https://wa.me/55${c.phone.replace(/\D/g, '').replace(/^55/, '')}?text=${encodeURIComponent(text)}` : null
  return (
    <Modal open onClose={onClose} title={c.title ?? 'Acesso criado'}>
      <div className="space-y-4">
        <div className="rounded-xl bg-black/40 p-4 space-y-2 text-sm">
          <p><span className="text-[var(--gray-text)]">Nome:</span> {c.name}</p>
          <p><span className="text-[var(--gray-text)]">E-mail (login):</span> {c.email}</p>
          <p><span className="text-[var(--gray-text)]">Senha temporária:</span> <b className="text-[var(--gold)] text-lg tracking-wider">{c.password}</b></p>
        </div>
        <p className="text-xs text-yellow-400">Anote ou envie agora: por segurança esta senha não aparece de novo. Se perder, gere uma nova.</p>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="secondary" onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000) }}>{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copiado' : 'Copiar mensagem'}</Button>
          {wa && <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-semibold"><MessageCircle className="w-4 h-4" /> Enviar por WhatsApp</a>}
          <Button type="button" onClick={onClose} className="ml-auto">Fechar</Button>
        </div>
      </div>
    </Modal>
  )
}
