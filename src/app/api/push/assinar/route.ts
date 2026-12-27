import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  const s = (await req.json().catch(() => null))?.subscription as { endpoint?: string; keys?: { p256dh?: string; auth?: string } } | undefined
  if (!s?.endpoint || !s.keys?.p256dh || !s.keys?.auth) return NextResponse.json({ error: 'Inscrição inválida.' }, { status: 400 })
  const { error } = await supabase.from('push_subscriptions').upsert({ user_id: user.id, endpoint: s.endpoint, p256dh: s.keys.p256dh, auth: s.keys.auth, user_agent: req.headers.get('user-agent')?.slice(0, 200) ?? null }, { onConflict: 'endpoint' })
  if (error) return NextResponse.json({ error: 'Não foi possível salvar.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  const endpoint = (await req.json().catch(() => null))?.endpoint as string | undefined
  if (endpoint) await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint).eq('user_id', user.id)
  return NextResponse.json({ ok: true })
}
