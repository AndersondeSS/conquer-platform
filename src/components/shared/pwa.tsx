'use client'

import { useCallback, useEffect, useState } from 'react'
import { Bell, BellOff, Download, Share, SquarePlus, X } from 'lucide-react'
import { Card } from '@/components/ui/card'

/** Registra o service worker (necessário para instalar o app e receber notificações). */
export function PwaRegister() {
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})
  }, [])
  return null
}

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

function b64ToUint8(s: string) {
  const pad = '='.repeat((4 - (s.length % 4)) % 4)
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

export type PushState = 'loading' | 'unsupported' | 'need-install' | 'not-configured' | 'off' | 'on' | 'denied'

export function useInstall() {
  const [evt, setEvt] = useState<BIPEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const [ios, setIos] = useState(false)
  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
    setInstalled(standalone)
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
    const onBip = (e: Event) => { e.preventDefault(); setEvt(e as BIPEvent) }
    const onInst = () => { setInstalled(true); setEvt(null) }
    window.addEventListener('beforeinstallprompt', onBip); window.addEventListener('appinstalled', onInst)
    return () => { window.removeEventListener('beforeinstallprompt', onBip); window.removeEventListener('appinstalled', onInst) }
  }, [])
  const install = useCallback(async () => { if (!evt) return; await evt.prompt(); await evt.userChoice.catch(() => {}); setEvt(null) }, [evt])
  return { installed, ios, canPrompt: !!evt, install }
}

export function usePush() {
  const [state, setState] = useState<PushState>('loading')
  const [key, setKey] = useState('')
  const { installed, ios } = useInstall()

  const refresh = useCallback(async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
      setState(ios && !installed ? 'need-install' : 'unsupported'); return
    }
    const st = await fetch('/api/push/status').then((r) => r.json()).catch(() => null)
    if (!st?.configured) { setState('not-configured'); return }
    setKey(st.publicKey)
    if (Notification.permission === 'denied') { setState('denied'); return }
    const reg = await navigator.serviceWorker.ready
    const sub = await reg.pushManager.getSubscription()
    setState(sub && Notification.permission === 'granted' ? 'on' : 'off')
  }, [ios, installed])
  useEffect(() => { refresh() }, [refresh])

  const enable = useCallback(async () => {
    try {
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') { setState(perm === 'denied' ? 'denied' : 'off'); return false }
      const reg = await navigator.serviceWorker.ready
      const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(key) })
      const r = await fetch('/api/push/assinar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON() }) })
      if (!r.ok) throw new Error()
      setState('on'); return true
    } catch { setState('off'); return false }
  }, [key])

  const disable = useCallback(async () => {
    const reg = await navigator.serviceWorker.ready
    const sub = await reg.pushManager.getSubscription()
    if (sub) { await fetch('/api/push/assinar', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }); await sub.unsubscribe() }
    setState('off')
  }, [])
  return { state, enable, disable }
}

/** Cartão do portal do aluno: instalar o app e ligar as notificações. Some quando está tudo pronto ou o aluno dispensa. */
export function AppCard() {
  const { installed, ios, canPrompt, install } = useInstall()
  const { state, enable } = usePush()
  const [hidden, setHidden] = useState(true)
  useEffect(() => { try { setHidden(localStorage.getItem('cf-app-card') === 'off') } catch { setHidden(false) } }, [])
  const dismiss = () => { setHidden(true); try { localStorage.setItem('cf-app-card', 'off') } catch { /* sem armazenamento */ } }
  const needInstall = !installed && (canPrompt || ios)
  const needPush = state === 'off'
  if (hidden || state === 'loading' || (!needInstall && !needPush)) return null
  return (
    <Card className="relative">
      <button onClick={dismiss} aria-label="Dispensar" className="absolute top-3 right-3 text-[var(--gray-text)] hover:text-[var(--white)]"><X className="w-4 h-4" /></button>
      <p className="text-sm font-semibold mb-1">Leve o CONQUER FIT no seu celular</p>
      <p className="text-xs text-[var(--gray-text)] mb-4">Abra como um aplicativo e receba aviso do treino e das mensagens do seu personal.</p>
      <div className="flex flex-wrap gap-3">
        {needInstall && canPrompt && <button onClick={install} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--gold)] text-black text-xs font-semibold uppercase tracking-wider"><Download className="w-4 h-4" /> Instalar app</button>}
        {needPush && <button onClick={enable} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[var(--gold)] text-[var(--gold)] text-xs font-semibold uppercase tracking-wider"><Bell className="w-4 h-4" /> Ativar notificações</button>}
      </div>
      {needInstall && !canPrompt && ios && (
        <ol className="mt-3 text-xs text-[var(--gray-text)] space-y-1.5">
          <li className="flex items-center gap-2"><Share className="w-4 h-4 text-[var(--gold)] shrink-0" /> Toque em <b className="text-[var(--white)]">Compartilhar</b> no Safari.</li>
          <li className="flex items-center gap-2"><SquarePlus className="w-4 h-4 text-[var(--gold)] shrink-0" /> Escolha <b className="text-[var(--white)]">Adicionar à Tela de Início</b>.</li>
          <li className="flex items-center gap-2"><Bell className="w-4 h-4 text-[var(--gold)] shrink-0" /> Abra pelo ícone novo e ative as notificações.</li>
        </ol>
      )}
    </Card>
  )
}

/** Interruptor simples de notificações (perfil do aluno). */
export function PushSwitch() {
  const { state, enable, disable } = usePush()
  const txt: Record<PushState, string> = { loading: 'Verificando...', unsupported: 'Este aparelho não suporta notificações.', 'need-install': 'No iPhone, instale o app na Tela de Início para receber notificações.', 'not-configured': 'Notificações ainda não ativadas pelo personal.', off: 'Desligadas', on: 'Ligadas neste aparelho', denied: 'Bloqueadas no navegador. Libere nas configurações do aparelho.' }
  return (
    <div className="flex items-center justify-between gap-4 p-3 bg-[var(--graphite)] rounded-lg border border-[var(--gray-dark)]">
      <div className="flex items-center gap-3">{state === 'on' ? <Bell className="w-5 h-5 text-[var(--gold)]" /> : <BellOff className="w-5 h-5 text-[var(--gray-text)]" />}<div><p className="text-sm font-medium">Notificações</p><p className="text-xs text-[var(--gray-text)]">{txt[state]}</p></div></div>
      {(state === 'off' || state === 'on') && <button onClick={state === 'on' ? disable : enable} className="px-4 py-2 rounded-full border border-[var(--gray-dark)] text-xs font-semibold uppercase tracking-wider hover:border-[var(--gold)]">{state === 'on' ? 'Desligar' : 'Ligar'}</button>}
    </div>
  )
}
