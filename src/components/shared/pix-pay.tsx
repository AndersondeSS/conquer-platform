'use client'

import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { Copy, Check } from 'lucide-react'
import { buildPixPayload, normalizeKey, type PixKeyType } from '@/lib/pix-brcode'
import { brl } from '@/lib/format'

export type PixSettings = { enabled: boolean; key_type: PixKeyType; pix_key: string; receiver_name: string; city: string }

/** Monta o copia e cola a partir das configuracoes; null se o Pix ainda nao foi configurado. */
export function pixPayloadFor(s: PixSettings | null, amount: number, txid?: string): string | null {
  if (!s || !s.enabled) return null
  const key = normalizeKey(s.key_type, s.pix_key)
  if (!key || !s.receiver_name.trim()) return null
  return buildPixPayload({ key, name: s.receiver_name, city: s.city, amount, txid })
}

/** QR + copia e cola de um valor. */
export function PixPay({ settings, amount, txid }: { settings: PixSettings | null; amount: number; txid?: string }) {
  const payload = useMemo(() => pixPayloadFor(settings, amount, txid), [settings, amount, txid])
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let alive = true
    if (!payload) { setQr(''); return }
    QRCode.toDataURL(payload, { margin: 1, width: 320, errorCorrectionLevel: 'M' }).then((u) => { if (alive) setQr(u) }).catch(() => {})
    return () => { alive = false }
  }, [payload])

  async function copy() {
    if (!payload) return
    try { await navigator.clipboard.writeText(payload) } catch {
      const t = document.createElement('textarea'); t.value = payload; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove()
    }
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  if (!payload) return <p className="text-sm text-[var(--gray-text)]">O Pix ainda não foi configurado pelo seu professor. Fale com ele pelo WhatsApp.</p>
  return (
    <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
      <div className="bg-white p-3 rounded-xl shrink-0">
        {qr ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={qr} alt="QR Code Pix" width={200} height={200} className="w-[200px] h-[200px]" /> : <div className="w-[200px] h-[200px]" />}
      </div>
      <div className="min-w-0 w-full space-y-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--gray-text)]">Valor</p>
          <p className="text-2xl font-bold text-[var(--gold)]">{brl(amount)}</p>
          <p className="text-xs text-[var(--gray-text)] mt-1">Para {settings!.receiver_name}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--gray-text)] mb-1">Pix copia e cola</p>
          <p className="text-[11px] leading-snug break-all bg-[var(--black)] border border-[var(--gray-dark)] rounded-lg p-3 max-h-20 overflow-y-auto text-[var(--gray-text)]">{payload}</p>
        </div>
        <button type="button" onClick={copy} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[var(--gold)] text-[var(--black)] hover:bg-[var(--gold-light)] transition-colors">
          {copied ? <><Check className="w-4 h-4" /> Copiado</> : <><Copy className="w-4 h-4" /> Copiar código Pix</>}
        </button>
        <p className="text-xs text-[var(--gray-text)]">No app do seu banco, escolha Pix, depois Pix copia e cola (ou leia o QR) e confira o nome de quem recebe antes de pagar.</p>
      </div>
    </div>
  )
}
