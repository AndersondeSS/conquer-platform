'use client'

import { useEffect, useRef, useState } from 'react'
import { ImagePlus, RotateCcw, Loader2, Crop } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { DEFAULT_FOCUS, focusStyle, type Focus, type FocusMap } from '@/lib/site-config'
import { createClient } from '@/lib/supabase/client'
import { PHOTO_SLOTS, withFallbacks, type PhotoSlotKey, type SitePhotos } from '@/lib/site-photos'
import { salvarFoto, salvarConfig } from '@/app/admin/configuracoes/actions'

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
  const [focus, setFocus] = useState<FocusMap>({})
  const [edit, setEdit] = useState<PhotoSlotKey | null>(null)
  const [draft, setDraft] = useState<Focus>(DEFAULT_FOCUS)
  const inputs = useRef<Partial<Record<PhotoSlotKey, HTMLInputElement | null>>>({})

  useEffect(() => {
    supabase
      .from('site_settings')
      .select('value')
      .eq('key', 'photos')
      .maybeSingle()
      .then(({ data }) => setPhotos(withFallbacks(data?.value as Record<string, string> | undefined)))
  }, [supabase])

  useEffect(() => {
    supabase.from('site_settings').select('value').eq('key', 'photo_focus').maybeSingle().then(({ data }) => setFocus((data?.value as FocusMap) ?? {}))
  }, [supabase])

  const ratio = (k: PhotoSlotKey) => (k === 'perfil' ? '1 / 1' : '3 / 4')
  const initial = (k: PhotoSlotKey): Focus => focus[k] ?? (k === 'hero' ? { x: 50, y: 15, zoom: 1 } : k === 'perfil' ? { x: 50, y: 30, zoom: 1 } : { x: 50, y: 25, zoom: 1 })
  function abrirEnquadre(k: PhotoSlotKey) { setDraft(initial(k)); setEdit(k) }
  async function salvarEnquadre() {
    if (!edit) return
    const next = { ...focus, [edit]: draft }
    setBusy(edit)
    const r = await salvarConfig('photo_focus', next)
    setBusy(null)
    if (r.ok) { setFocus(next); setEdit(null); setMsg({ type: 'ok', text: 'Enquadramento salvo! Já aparece no site.' }) }
    else setMsg({ type: 'erro', text: r.error })
  }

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
              <img src={photos[s.key]} alt={s.alt} className="w-full h-full object-cover" style={focusStyle(initial(s.key))} />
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
                  title="Ajustar enquadramento"
                  disabled={busy !== null}
                  onClick={() => abrirEnquadre(s.key)}
                  className="px-3 py-2 rounded-lg border border-[var(--gray-dark)] text-[var(--gray-text)] hover:text-white disabled:opacity-50"
                >
                  <Crop className="w-3.5 h-3.5" />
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
      <Modal open={edit !== null} onClose={() => setEdit(null)} title="Ajustar enquadramento">
        {edit && (
          <div className="space-y-4">
            <p className="text-xs text-[var(--gray-text)]">Veja como a foto fica no site e ajuste até o Jorge ficar bem enquadrado. Use o zoom para cortar bordas brancas ou barras da foto.</p>
            <div className="mx-auto w-full max-w-[260px] rounded-xl overflow-hidden border border-[var(--gold)]/40 bg-black" style={{ aspectRatio: ratio(edit) }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photos[edit]} alt="" className="w-full h-full object-cover" style={focusStyle(draft)} />
            </div>
            {([['x', 'Esquerda ↔ Direita', 0, 100, 1], ['y', 'Topo ↕ Base', 0, 100, 1], ['zoom', 'Zoom', 1, 3, 0.05]] as const).map(([k, label, min, max, step]) => (
              <label key={k} className="block text-xs text-[var(--gray-text)]">{label}
                <input type="range" min={min} max={max} step={step} value={draft[k]} onChange={(e) => setDraft((d) => ({ ...d, [k]: Number(e.target.value) }))} className="w-full accent-[var(--gold)]" />
              </label>))}
            <div className="flex gap-3">
              <button type="button" onClick={salvarEnquadre} disabled={busy !== null} className="px-6 py-3 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold uppercase tracking-wider disabled:opacity-50">Salvar enquadramento</button>
              <button type="button" onClick={() => setDraft(DEFAULT_FOCUS)} className="px-4 py-3 rounded-lg border border-[var(--gray-dark)] text-sm text-[var(--gray-text)]">Redefinir</button>
            </div>
          </div>)}
      </Modal>
    </div>
  )
}
