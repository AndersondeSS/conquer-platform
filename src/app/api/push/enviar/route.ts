import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendPush } from '@/lib/push'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!p || !['owner', 'admin', 'trainer', 'staff'].includes(p.role)) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  const b = (await req.json().catch(() => ({}))) as { audience?: string; title?: string; body?: string; url?: string }
  const title = (b.title ?? '').trim().slice(0, 80), body = (b.body ?? '').trim().slice(0, 240)
  if (!title || !body) return NextResponse.json({ error: 'Escreva o título e a mensagem.' }, { status: 400 })
  const url = '/avisos'
  let ids: string[] | null
  if (b.audience === 'me') ids = [user.id]
  else if (b.audience === 'all') ids = null
  else return NextResponse.json({ error: 'Público inválido.' }, { status: 400 })
  await supabase.from('push_messages').insert({ title, body, audience: b.audience, sent_by: user.id })
  const r = await sendPush(ids, { title, body, url })
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 503 })
  return NextResponse.json(r)
}
