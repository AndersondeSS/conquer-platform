'use server'

import { updateTag } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

/** Aprova, recusa, volta para pendente ou exclui um depoimento (somente equipe). */
export async function moderarDepoimento(id: string, acao: 'approved' | 'rejected' | 'pending' | 'delete') {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false as const, error: 'Faça login novamente.' }
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!p || !['owner', 'admin', 'trainer', 'staff'].includes(p.role)) return { ok: false as const, error: 'Sem permissão.' }
  const r = acao === 'delete' ? await supabase.from('site_reviews').delete().eq('id', id) : await supabase.from('site_reviews').update({ status: acao }).eq('id', id)
  if (r.error) return { ok: false as const, error: r.error.message }
  updateTag('site-reviews')
  return { ok: true as const }
}
