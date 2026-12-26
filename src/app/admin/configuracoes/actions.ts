'use server'

import { updateTag } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { PHOTO_SLOTS, type PhotoSlotKey } from '@/lib/site-photos'

export async function salvarFoto(slot: PhotoSlotKey, url: string | null) {
  if (!PHOTO_SLOTS.some((s) => s.key === slot)) return { ok: false, error: 'Posição de foto inválida.' }
  if (url && !/^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/site-photos\//.test(url)) {
    return { ok: false, error: 'Endereço de foto inválido.' }
  }

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, error: 'Faça login novamente.' }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || !['owner', 'admin'].includes(profile.role)) {
    return { ok: false, error: 'Apenas administradores podem trocar as fotos.' }
  }

  const { data: current } = await supabase.from('site_settings').select('value').eq('key', 'photos').maybeSingle()
  const value: Record<string, string> = { ...(current?.value as Record<string, string> | undefined) }
  if (url) value[slot] = url
  else delete value[slot]

  const { error } = await supabase
    .from('site_settings')
    .upsert({ key: 'photos', value, updated_at: new Date().toISOString() })
  if (error) return { ok: false, error: error.message }

  updateTag('site-photos')
  return { ok: true as const }
}
