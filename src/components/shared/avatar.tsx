'use client'

import { useEffect, useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { useSupabase } from '@/lib/use-session'

const cache = new Map<string, { url: string; at: number }>()

export function Avatar({ path, name, size = 40 }: { path?: string | null; name?: string | null; size?: number }) {
  const supabase = useSupabase()
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    if (!path) { setUrl(null); return }
    const hit = cache.get(path)
    if (hit && Date.now() - hit.at < 45 * 60 * 1000) { setUrl(hit.url); return }
    supabase.storage.from('avatars').createSignedUrl(path, 3600).then(({ data }) => {
      if (!alive || !data?.signedUrl) return
      cache.set(path, { url: data.signedUrl, at: Date.now() }); setUrl(data.signedUrl)
    })
    return () => { alive = false }
  }, [path, supabase])
  const initials = (name ?? '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')
  return url
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={url} alt={name ?? ''} width={size} height={size} className="rounded-full object-cover shrink-0 border border-[var(--gold)]/40" style={{ width: size, height: size }} />
    : <span className="rounded-full shrink-0 flex items-center justify-center bg-[var(--gold)]/15 text-[var(--gold)] font-semibold border border-[var(--gold)]/30" style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials}</span>
}

async function quadrada(file: File, lado = 600): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const s = Math.min(bmp.width, bmp.height)
  const c = document.createElement('canvas'); c.width = lado; c.height = lado
  c.getContext('2d')!.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 4 > 0 ? Math.max(0, (bmp.height - s) / 3) : 0, s, s, 0, 0, lado, lado)
  return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Falha ao preparar a foto.'))), 'image/jpeg', 0.88))
}

export async function enviarAvatar(supabase: ReturnType<typeof useSupabase>, studentId: string, file: File, oldPath?: string | null) {
  if (!file.type.startsWith('image/')) throw new Error('Escolha uma imagem (JPG, PNG ou WebP).')
  const blob = await quadrada(file)
  const np = `${studentId}/avatar-${Date.now()}.jpg`
  const up = await supabase.storage.from('avatars').upload(np, blob, { contentType: 'image/jpeg' })
  if (up.error) throw new Error('Não foi possível enviar a foto.')
  const { error } = await supabase.rpc('set_student_avatar', { p_student: studentId, p_path: np })
  if (error) throw new Error('Não foi possível salvar a foto.')
  if (oldPath) await supabase.storage.from('avatars').remove([oldPath])
  return np
}

/** Foto de perfil do aluno: recorta em quadrado, envia e atualiza o cadastro */
export function AvatarUpload({ studentId, path, name, onChange, size = 88 }: { studentId: string; path?: string | null; name?: string | null; onChange?: (p: string | null) => void; size?: number }) {
  const supabase = useSupabase()
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [cur, setCur] = useState(path ?? null)
  useEffect(() => setCur(path ?? null), [path])

  async function send(file: File | undefined) {
    if (!file) return
    setErr(''); setBusy(true)
    try {
      const np = await enviarAvatar(supabase, studentId, file, cur)
      setCur(np); onChange?.(np)
    } catch (e) { setErr(e instanceof Error ? e.message : 'Erro ao enviar.') }
    setBusy(false)
    if (ref.current) ref.current.value = ''
  }
  async function remover() {
    if (!cur) return
    setBusy(true)
    await supabase.rpc('set_student_avatar', { p_student: studentId, p_path: null })
    await supabase.storage.from('avatars').remove([cur])
    setCur(null); onChange?.(null); setBusy(false)
  }
  return (
    <div className="flex items-center gap-4">
      <Avatar path={cur} name={name} size={size} />
      <div className="space-y-1">
        <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => send(e.target.files?.[0])} />
        <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--gold)] text-[var(--gold)] text-xs font-semibold uppercase tracking-wider disabled:opacity-50"><Camera className="w-4 h-4" />{busy ? 'Enviando...' : cur ? 'Trocar foto' : 'Adicionar foto'}</button>
        {cur && <button type="button" disabled={busy} onClick={remover} className="block text-xs text-[var(--gray-text)] hover:text-red-400">Remover foto</button>}
        {err && <p className="text-xs text-red-400">{err}</p>}
      </div>
    </div>
  )
}
