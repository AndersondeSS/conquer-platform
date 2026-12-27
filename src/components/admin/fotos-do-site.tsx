'use client'

import { useEffect, useRef, useState } from 'react'
import { ImagePlus, RotateCcw, Loader2, Crop, Film, Image as ImageIcon } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { defaultFocus, focusStyle, mediaOpt, type Focus, type FocusMap, type MediaOpt, type MediaOpts } from '@/lib/site-config'
import { SlotMedia } from '@/components/shared/slot-media'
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
  const [opts, setOpts] = useState<MediaOpts>({})
  const [edit, setEdit] = useState<PhotoSlotKey | null>(null)
  const [draft, setDraft] = useState<Focus>({ x: 50, y: 50, zoom: 1 })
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

  useEffect(() => {
    supabase.from('site_settings').select('value').eq('key', 'photo_opts').maybeSingle().then(({ data }) => setOpts((data?.value as MediaOpts) ?? {}))
  }, [supabase])

  const opt = (k: PhotoSlotKey) => mediaOpt(opts, k)
  /** Salva na hora a opção de uma foto (mostrar/esconder, foto/vídeo, enquadramento, vídeo) */
  async function setOpt(k: PhotoSlotKey, patch: Partial<MediaOpt>, okMsg = 'Salvo! O site já reflete a mudança.') {
    const next = { ...opts, [k]: { ...opt(k), ...patch } }
    setOpts(next)
    const r = await salvarConfig('photo_opts', next)
    setMsg(r.ok ? { type: 'ok', text: okMsg } : { type: 'erro', text: r.error })
  }
  async function enviarVideo(k: PhotoSlotKey, file: File | undefined) {
    if (!file) return
    setMsg(null)
    if (file.size > 50 * 1024 * 1024) return setMsg({ type: 'erro', text: 'O vídeo passa de 50 MB. Reduza o tamanho ou use um link do YouTube.' })
    setBusy(k)
    const ext = (file.name.split('.').pop() ?? 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '')
    const np = `${crypto.randomUUID()}.${ext}`
    const r = await supabase.storage.from('site-videos').upload(np, file, { contentType: file.type || 'video/mp4' })
    if (r.error) { setBusy(null); return setMsg({ type: 'erro', text: 'Não foi possível enviar o vídeo: ' + r.error.message }) }
    const old = opt(k).vpath
    if (old) await supabase.storage.from('site-videos').remove([old])
    await setOpt(k, { kind: 'video', vpath: np, vurl: '' }, 'Vídeo enviado! Já aparece no site.')
    setBusy(null)
  }
  async function tirarVideo(k: PhotoSlotKey) {
    const old = opt(k).vpath
    if (old) await supabase.storage.from('site-videos').remove([old])
    await setOpt(k, { kind: 'photo', vpath: '', vurl: '' }, 'Vídeo removido. Voltou a aparecer a foto.')
  }

  const ratio = (k: PhotoSlotKey) => (k === 'perfil' ? '1 / 1' : '3 / 4')
  const initial = (k: PhotoSlotKey): Focus => focus[k] ?? defaultFocus(k)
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
        Controle o que aparece na página inicial. Desligue qualquer foto e o site se reorganiza sozinho, como se ela nunca tivesse existido. Cada foto pode ser trocada por um vídeo. Use apenas fotos e vídeos do próprio Jorge.
      </p>
      {msg && (
        <div className={`mb-4 p-3 rounded-lg text-sm border ${msg.type === 'ok' ? 'border-[var(--success)]/40 text-[var(--success)]' : 'border-red-500/40 text-red-400'}`}>
          {msg.text}
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {PHOTO_SLOTS.map((s) => (
          <div key={s.key} className="bg-[var(--black)] border border-[var(--gray-dark)] rounded-xl overflow-hidden">
            <div className={`relative aspect-[4/3] bg-[var(--graphite)] overflow-hidden ${opt(s.key).enabled ? '' : 'opacity-40'}`}>
              <SlotMedia src={photos[s.key]} alt={s.alt} opt={opt(s.key)} focus={initial(s.key)} sizes="(min-width: 768px) 30vw, 50vw" />
              {!opt(s.key).enabled && <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold uppercase tracking-wider bg-black/50">Escondida no site</span>}
              {busy === s.key && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-[var(--gold)]" />
                </div>
              )}
            </div>
            <div className="p-3">
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-sm font-medium">{s.label}</p><p className="text-xs text-[var(--gray-text)]">{s.where}</p></div>
                <button type="button" role="switch" aria-checked={opt(s.key).enabled} aria-label={`Mostrar ${s.label} no site`} onClick={() => setOpt(s.key, { enabled: !opt(s.key).enabled })} className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${opt(s.key).enabled ? 'bg-[var(--gold)]' : 'bg-[var(--gray-dark)]'}`}>
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${opt(s.key).enabled ? 'left-[22px]' : 'left-0.5'}`} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1 mt-3 p-1 rounded-lg bg-[var(--graphite)]">
                {([['photo', 'Foto', ImageIcon], ['video', 'Vídeo', Film]] as const).map(([kind, label, Icon]) => (
                  <button key={kind} type="button" onClick={() => setOpt(s.key, { kind })} className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-md ${opt(s.key).kind === kind ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)]'}`}><Icon className="w-3.5 h-3.5" /> {label}</button>
                ))}
              </div>
              <label className="block text-xs text-[var(--gray-text)] mt-3">Enquadramento
                <select value={opt(s.key).fit} onChange={(e) => setOpt(s.key, { fit: e.target.value as MediaOpt['fit'] })} className="mt-1 w-full bg-[var(--black)] border border-[var(--gray-dark)] rounded-lg px-3 py-2 text-sm text-[var(--white)]">
                  <option value="cover">Preencher o quadro (corta as bordas)</option>
                  <option value="contain">Mostrar inteira, sem cortar</option>
                </select>
              </label>
              <p className="text-xs text-[var(--gray-text)] my-3">{s.hint}</p>
              {opt(s.key).kind === 'video' ? (
                <div className="space-y-2">
                  <input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={busy !== null} onChange={(e) => { enviarVideo(s.key, e.target.files?.[0]); e.target.value = '' }} className="block w-full text-xs text-[var(--gray-text)] file:mr-2 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-[var(--gold)] file:text-black file:font-semibold" />
                  <input defaultValue={opt(s.key).vurl} key={opt(s.key).vpath} placeholder="ou link: YouTube, Vimeo ou MP4" onBlur={(e) => { const v = e.target.value.trim(); if (v !== opt(s.key).vurl) setOpt(s.key, { vurl: v, vpath: v ? '' : opt(s.key).vpath }) }} className="w-full bg-[var(--black)] border border-[var(--gray-dark)] rounded-lg px-3 py-2 text-xs text-[var(--white)]" />
                  <p className="text-[11px] text-[var(--gray-text)]">MP4 de até 50 MB, curto e sem som. Sem vídeo válido, aparece a foto.</p>
                  {(opt(s.key).vpath || opt(s.key).vurl) && <button type="button" onClick={() => tirarVideo(s.key)} className="text-xs text-red-400 hover:underline">Remover vídeo e voltar para a foto</button>}
                </div>
              ) : null}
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
              {opt(s.key).kind === 'photo' && <div className="flex gap-2">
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
                  className="px-3 py-2 rounded-lg border border-[var(--gray-dark)] text-[var(--gray-text)] hover:text-[var(--white)] disabled:opacity-50"
                >
                  <Crop className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Voltar à foto original"
                  disabled={busy !== null}
                  onClick={() => restaurar(s.key)}
                  className="px-3 py-2 rounded-lg text-[var(--gray-text)] hover:text-[var(--white)] hover:bg-[var(--gray-dark)] disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>}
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
              <button type="button" onClick={() => edit && setDraft(defaultFocus(edit))} className="px-4 py-3 rounded-lg border border-[var(--gray-dark)] text-sm text-[var(--gray-text)]">Redefinir</button>
            </div>
          </div>)}
      </Modal>
    </div>
  )
}
