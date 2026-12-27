'use client'

import { useRef, useState } from 'react'
import { ScanLine, Upload } from 'lucide-react'
import { Field, Notice, inputCls } from '@/components/ui/form'
import { FORM_SECTIONS, METRICS, SEGS, metricDef } from '@/lib/inbody'

type Props = { f: Record<string, string>; set: (patch: Record<string, string>) => void; onFile: (file: Blob | null) => void }

/** Reduz a imagem para caber no envio (máx. 1800px, JPEG) */
async function pdfToImage(file: File): Promise<File> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
  const page = await doc.getPage(1)
  const base = page.getViewport({ scale: 1 })
  const vp = page.getViewport({ scale: Math.min(3, 2000 / Math.max(base.width, base.height)) })
  const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height)
  await page.render({ canvas: c, canvasContext: c.getContext('2d')!, viewport: vp }).promise
  const blob = await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), 'image/jpeg', 0.92))
  return new File([blob], 'laudo.jpg', { type: 'image/jpeg' })
}

export async function shrinkImage(input: File): Promise<Blob> {
  const file = input.type === 'application/pdf' || input.name.toLowerCase().endsWith('.pdf') ? await pdfToImage(input) : input
  const url = URL.createObjectURL(file)
  const img = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url })
  const k = Math.min(1, 1800 / Math.max(img.width, img.height))
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  URL.revokeObjectURL(url)
  return await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), 'image/jpeg', 0.9))
}

const sm = inputCls + ' !px-3 !py-2'

export function InBodyForm({ f, set, onFile }: Props) {
  const inp = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro' | 'info'; m: string } | null>(null)
  const bind = (k: string) => ({ value: f[k] ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set({ [k]: e.target.value }) })

  async function pick(file: File | undefined) {
    if (!file) return
    setBusy(true); setMsg(null)
    try {
      const blob = await shrinkImage(file)
      onFile(blob)
      const fd = new FormData(); fd.append('file', blob, 'laudo.jpg')
      const r = await fetch('/api/inbody/ler', { method: 'POST', body: fd })
      const j = await r.json()
      if (!r.ok) setMsg({ t: j.disabled ? 'info' : 'erro', m: j.error })
      else { set(j.fields); setMsg({ t: 'ok', m: 'Laudo lido! Confira os valores abaixo antes de salvar.' }) }
    } catch { setMsg({ t: 'erro', m: 'Não foi possível abrir o arquivo. Envie uma foto (JPG/PNG) ou um PDF do laudo.' }) }
    setBusy(false)
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-dashed border-[var(--gold)]/50 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <ScanLine className="w-6 h-6 text-[var(--gold)] shrink-0" />
        <div className="flex-1 text-sm"><p className="font-medium">Enviar o laudo InBody (foto ou PDF)</p><p className="text-[var(--gray-text)] text-xs">O sistema lê o laudo e preenche tudo. A imagem fica guardada na avaliação.</p></div>
        <input ref={inp} type="file" accept="image/*,application/pdf" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = "" }} />
        <button type="button" disabled={busy} onClick={() => inp.current?.click()} className="px-4 py-2 rounded-lg bg-[var(--gold)] text-black text-sm font-semibold flex items-center gap-2 disabled:opacity-50"><Upload className="w-4 h-4" />{busy ? 'Lendo...' : 'Escolher arquivo'}</button>
      </div>
      {msg && <Notice type={msg.t}>{msg.m}</Notice>}

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <Field label="Data do exame"><input type="date" {...bind('date')} className={sm} /></Field>
        <Field label="Altura (cm)"><input {...bind('height')} inputMode="decimal" className={sm} /></Field>
        <Field label="Idade"><input {...bind('age')} inputMode="numeric" className={sm} /></Field>
        <Field label="Sexo"><select {...bind('sex')} className={sm}><option value="">—</option><option value="F">Feminino</option><option value="M">Masculino</option></select></Field>
        <Field label="ID do exame"><input {...bind('exam_id')} className={sm} /></Field>
      </div>

      {FORM_SECTIONS.map((sec) => (
        <div key={sec.title}>
          <p className="text-sm font-semibold text-[var(--gold)] mb-2">{sec.title}</p>
          <div className="space-y-2">
            {sec.keys.map((k) => { const m = metricDef(k); return (
              <div key={k} className="grid grid-cols-[1fr_5.5rem_4.5rem_4.5rem] sm:grid-cols-[1fr_7rem_6rem_6rem] gap-2 items-center">
                <label className="text-sm text-[var(--gray-text)]">{m.label} <span className="opacity-60">{m.unit}</span></label>
                <input {...bind(k)} inputMode="decimal" placeholder="valor" className={sm} />
                {m.ranged ? <><input {...bind(k + '__min')} inputMode="decimal" placeholder="mín" className={sm} /><input {...bind(k + '__max')} inputMode="decimal" placeholder="máx" className={sm} /></> : <><span /><span /></>}
              </div>) })}
          </div>
        </div>
      ))}
      <p className="text-xs text-[var(--gray-text)] -mt-3">Mín/máx = faixa normal impressa no laudo (entre parênteses).</p>

      {([['sl', 'Massa magra segmentar'], ['sf', 'Gordura segmentar']] as const).map(([p, title]) => (
        <div key={p}>
          <p className="text-sm font-semibold text-[var(--gold)] mb-2">{title}</p>
          <div className="space-y-2">{SEGS.map(([k, l]) => (
            <div key={k} className="grid grid-cols-[1fr_5.5rem_5.5rem] gap-2 items-center"><label className="text-sm text-[var(--gray-text)]">{l}</label><input {...bind(`${p}_${k}_kg`)} placeholder="kg" inputMode="decimal" className={sm} /><input {...bind(`${p}_${k}_pct`)} placeholder="%" inputMode="decimal" className={sm} /></div>))}</div>
        </div>
      ))}

      <div>
        <p className="text-sm font-semibold text-[var(--gold)] mb-2">Impedância (Ω)</p>
        <div className="grid grid-cols-[3.5rem_repeat(5,1fr)] gap-2 items-center text-xs text-[var(--gray-text)]">
          <span />{SEGS.map(([k]) => <span key={k} className="text-center uppercase">{k}</span>)}
          <span>20 kHz</span>{SEGS.map(([k]) => <input key={k} {...bind(`z20_${k}`)} inputMode="decimal" className={sm} />)}
          <span>100 kHz</span>{SEGS.map(([k]) => <input key={k} {...bind(`z100_${k}`)} inputMode="decimal" className={sm} />)}
        </div>
        <p className="text-xs text-[var(--gray-text)] mt-1">BD braço direito · BE braço esquerdo · TR tronco · PD perna direita · PE perna esquerda</p>
      </div>

      <Field label="Observações"><textarea rows={2} {...bind('notes')} className={inputCls} /></Field>
      <span className="hidden">{METRICS.length}</span>
    </div>
  )
}
