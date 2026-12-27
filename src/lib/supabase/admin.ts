import { createClient } from '@supabase/supabase-js'
import { randomInt } from 'crypto'

/** Cliente com poderes de administrador. Só pode ser usado no servidor. */
export function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) return null
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { autoRefreshToken: false, persistSession: false } })
}

export function tempPassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 10 }, () => chars[randomInt(chars.length)]).join('')
}

export const NOT_CONFIGURED = 'A criação de acessos ainda não foi ativada neste sistema (falta a chave de administrador no Vercel).'
