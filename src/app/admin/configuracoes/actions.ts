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

const CONFIG_KEYS = ['contact', 'theme', 'features', 'mentoria', 'photo_focus', 'hero_video', 'photo_opts'] as const
const HEX = /^#[0-9a-fA-F]{6}$/

/** Salva um bloco de configuração do site (somente proprietário/administrador) */
export async function salvarConfig(key: (typeof CONFIG_KEYS)[number], value: Record<string, unknown>) {
  if (!CONFIG_KEYS.includes(key)) return { ok: false as const, error: 'Configuração inválida.' }
  if (key === 'theme') {
    if (!HEX.test(String(value.accent)) || !HEX.test(String(value.accent_light))) return { ok: false as const, error: 'Cor inválida.' }
    value = { accent: value.accent, accent_light: value.accent_light, ui: value.ui === 'modern' ? 'modern' : 'classic', scheme: value.scheme === 'light' ? 'light' : 'dark' }
  }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false as const, error: 'Faça login novamente.' }
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!profile || !['owner', 'admin'].includes(profile.role)) return { ok: false as const, error: 'Apenas administradores podem alterar as configurações.' }
  const { error } = await supabase.from('site_settings').upsert({ key, value, updated_at: new Date().toISOString() })
  if (error) return { ok: false as const, error: error.message }
  updateTag('site-settings')
  return { ok: true as const }
}
