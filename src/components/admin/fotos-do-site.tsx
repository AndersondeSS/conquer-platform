'use client'

import { useEffect, useRef, useState } from 'react'
import { ImagePlus, RotateCcw, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { PHOTO_SLOTS, withFallbacks, type PhotoSlotKey, type SitePhotos } from '@/lib/site-photos'
import { salvarFoto } from '@/app/admin/configuracoes/actions'

async function prepararImagem(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const max = 1800
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Falha ao preparar a imagem.'))), 'image/jpeg', 0.85)
  )
}

export function FotosDoSite() {
  const supabase = createClient()
  const [photos, setPhotos] = useState<SitePhotos>(withFallbacks(null))
  const [busy, setBusy] = useState<PhotoSlotKey | null>(null)
  const [msg, setMsg] = useState<{ type: 'ok' | 'erro'; text: string } | null>(null)
  const inputs = useRef<Partial<Record<PhotoSlotKey, HTMLInputElement | null>>>({})

  useEffect(() => {
    supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'photos')
      .maybeSingle()
      .then(({ data }) => setPhotos(withFallbacks(data?.value as Record<string, string> | undefined)))
  }, [supabase])

  async function enviar(slot: PhotoSlotKey, file: File) {
    setMsg(null)
    if (!file.type.startsWith('image/')) return setMsg({ type: 'erro', text: 'Escolha um arquivo de imagem (JPG, PNG ou WebP).' })
    setBusy(slot)
    try {
      const blob = await prepararImagem(file)
      const path = `${slot}-${Date.now()}.jpg`
      const { error: upErr } = await supabase.storage.from('site-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false })
      if (upErr) throw new Error(upErr.message)
      const url = supabase.storage.from('site-photos').getPublicUrl(path).data.publicUrl
      const res = await salvarFoto(slot, url)
      if (!res.ok) throw new Error(res.error)
      setPhotos((p) => ({ ...p, [slot]: url }))
      setMsg({ type: 'ok', text: 'Foto atualizada! Já aparece no site.' })
    } catch (e) {
      setMsg({ type: 'erro', text: e instanceof Error ? e.message : 'Não foi possível enviar a foto.' })
    } finally {
      setBusy(null)
    }
  }

  async function restaurar(slot: PhotoSlotKey) {
    setMsg(null)
    setBusy(slot)
    const res = await salvarFoto(slot, null)
    if (res.ok) {
      setPhotos((p) => ({ ...p, [slot]: PHOTO_SLOTS.find((s) => s.key === slot)!.fallback }))
      setMsg({ type: 'ok', text: 'Foto original restaurada.' })
    } else setMsg({ type: 'erro', text: res.error ?? 'Erro ao restaurar.' })
    setBusy(null)
  }

  return (
    <div>
      <p className="text-xs text-[var(--gray-text)] mb-4">
        Troque as fotos do site institucional. Use apenas fotos do próprio Jorge. A imagem é ajustada automaticamente e aparece no site logo após o envio.
      </p>
      {msg && (
        <div className={`mb-4 p-3 rounded-lg text-sm border ${msg.type === 'ok' ? 'border-[var(--success)]/40 text-[var(--success)]' : 'border-red-500/40 text-red-400'}`}>
          {msg.text}
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {PHOTO_SLOTS.map((s) => (
          <div key={s.key} className="bg-[var(--black)] border border-[var(--gray-dark)] rounded-xl overflow-hidden">
            <div className="relative aspect-[4/3] bg-[var(--graphite)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photos[s.key]} alt={s.alt} className="w-full h-full object-cover" />
              {busy === s.key && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-[var(--gold)]" />
                </div>
              )}
            </div>
            <div className="p-3">
              <p className="text-sm font-medium">{s.label}</p>
              <p className="text-xs text-[var(--gray-text)] mb-3">{s.hint}</p>
              <input
                ref={(el) => { inputs.current[s.key] = el }}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) enviar(s.key, f)
                  e.target.value = ''
                }}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => inputs.current[s.key]?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg border border-[var(--gold)] text-[var(--gold)] hover:bg-[rgba(198,164,92,0.1)] disabled:opacity-50"
                >
                  <ImagePlus className="w-3.5 h-3.5" /> Trocar
                </button>
                <button
                  type="button"
                  title="Voltar à foto original"
                  disabled={busy !== null}
                  onClick={() => restaurar(s.key)}
                  className="px-3 py-2 rounded-lg text-[var(--gray-text)] hover:text-white hover:bg-[var(--gray-dark)] disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
