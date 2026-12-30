'use client'

import { useRef, useState } from 'react'
import { Star, Send, Loader2, Check } from 'lucide-react'

export function AvaliacaoForm() {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [name, setName] = useState('')
  const [comment, setComment] = useState('')
  const [site, setSite] = useState('')
  const t = useRef(0)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [err, setErr] = useState('')

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (!t.current) t.current = Date.now() - 5000
    setErr('')
    if (!rating) return setErr('Escolha de 1 a 5 estrelas.')
    setBusy(true)
    const r = await fetch('/api/avaliacoes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, rating, comment, site, t: t.current }) })
    const j = await r.json().catch(() => ({}))
    setBusy(false)
    if (!r.ok) return setErr(j.error ?? 'Não foi possível enviar agora.')
    setDone(true)
  }

  if (done) {
    return (
      <div className="rounded-[1.75rem] border border-[var(--gold)] bg-[var(--graphite)] p-8 text-center">
        <span className="mx-auto w-12 h-12 rounded-full bg-[var(--gold)] text-black flex items-center justify-center mb-4"><Check className="w-6 h-6" /></span>
        <p className="text-xl font-black uppercase font-[family-name:var(--font-heading)] mb-2">Obrigado pela avaliação!</p>
        <p className="text-sm text-[var(--gray-text)]">Ela aparece aqui no site depois que o Jorge conferir.</p>
      </div>
    )
  }
  const input = 'w-full bg-[var(--black)] border border-[var(--gray-dark)] rounded-xl px-4 py-3 text-sm text-[var(--white)] placeholder:text-[var(--gray-text)] focus:outline-none focus:border-[var(--gold)]'
  return (
    <form onSubmit={enviar} className="rounded-[1.75rem] border border-[var(--gray-dark)] bg-[var(--graphite)] p-6 sm:p-8 space-y-4">
      <p className="text-xl font-black uppercase font-[family-name:var(--font-heading)]">Deixe a sua avaliação</p>
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Nota de 1 a 5 estrelas">
        {[1, 2, 3, 4, 5].map((i) => (
          <button key={i} type="button" role="radio" aria-checked={rating === i} aria-label={`${i} estrela${i > 1 ? 's' : ''}`} onClick={() => setRating(i)} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(0)} className="p-1">
            <Star className={`w-8 h-8 transition-colors ${i <= (hover || rating) ? 'fill-[var(--gold)] text-[var(--gold)]' : 'text-[var(--gray-dark)]'}`} />
          </button>
        ))}
      </div>
      <input value={name} onFocus={() => { if (!t.current) t.current = Date.now() }} onChange={(e) => setName(e.target.value)} maxLength={60} required placeholder="Seu nome" className={input} />
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={600} minLength={10} required rows={4} placeholder="Conte como foi a sua experiência com o Jorge" className={input} />
      <input value={site} onChange={(e) => setSite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden className="hidden" name="site" />
      {err && <p className="text-sm text-red-400">{err}</p>}
      <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-bold uppercase tracking-wide bg-[var(--gold)] text-black disabled:opacity-60">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Enviar avaliação
      </button>
      <p className="text-xs text-[var(--gray-text)]">A avaliação é publicada depois de conferida. Não coloque links nem dados pessoais.</p>
    </form>
  )
}
