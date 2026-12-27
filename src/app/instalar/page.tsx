'use client'

import Link from 'next/link'
import { Bell, Download, MoreVertical, Share, SquarePlus, Check } from 'lucide-react'
import { Logo } from '@/components/shared/logo'
import { useInstall } from '@/components/shared/pwa'

/** Página pública para instalar o app: o personal envia este link ao aluno. */
export default function InstalarPage() {
  const { installed, ios, canPrompt, install } = useInstall()
  const step = 'flex items-start gap-3 rounded-xl border border-[var(--gray-dark)] bg-black/30 p-3 text-sm'
  const ico = 'mt-0.5 h-5 w-5 shrink-0 text-[var(--gold)]'
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 px-5 py-10">
      <div className="text-center">
        <Logo className="text-3xl" />
        <h1 className="mt-4 text-xl font-semibold">Instale o app no seu celular</h1>
        <p className="mt-1 text-sm text-[var(--gray-text)]">Abra seus treinos como um aplicativo e receba avisos do seu personal.</p>
      </div>

      {installed ? (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-4 text-center text-sm">
          <Check className="mx-auto mb-1 h-5 w-5 text-green-400" />O app já está instalado neste aparelho.
          <Link href="/login" className="mt-3 block rounded-full bg-[var(--gold)] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-black">Entrar</Link>
        </div>
      ) : canPrompt ? (
        <button onClick={install} className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--gold)] px-6 py-3 text-sm font-semibold uppercase tracking-wider text-black"><Download className="h-4 w-4" /> Instalar app</button>
      ) : ios ? (
        <ol className="space-y-2">
          <li className={step}><Share className={ico} /><span>Abra esta página no <b>Safari</b> e toque em <b>Compartilhar</b> (quadrado com seta para cima).</span></li>
          <li className={step}><SquarePlus className={ico} /><span>Toque em <b>Adicionar à Tela de Início</b> e depois em <b>Adicionar</b>.</span></li>
          <li className={step}><Bell className={ico} /><span>Abra pelo <b>ícone novo</b>, entre com seu e-mail e senha e ative as notificações.</span></li>
        </ol>
      ) : (
        <ol className="space-y-2">
          <li className={step}><MoreVertical className={ico} /><span>No <b>Chrome</b>, toque nos <b>três pontinhos</b> no canto superior direito.</span></li>
          <li className={step}><Download className={ico} /><span>Toque em <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>) e confirme.</span></li>
          <li className={step}><Bell className={ico} /><span>Abra pelo <b>ícone novo</b>, entre com seu e-mail e senha e ative as notificações.</span></li>
        </ol>
      )}

      {!installed && <p className="text-center text-xs text-[var(--gray-text)]">Não aparece a opção? Abra este link direto no Chrome (Android) ou no Safari (iPhone).</p>}
      <Link href="/login" className="text-center text-xs text-[var(--gold)] hover:underline">Já tenho o app, ir para o login</Link>
    </main>
  )
}
