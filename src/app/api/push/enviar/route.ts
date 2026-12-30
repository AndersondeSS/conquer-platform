import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendPush } from '@/lib/push'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!p || !['owner', 'admin', 'trainer', 'staff'].includes(p.role)) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  const b = (await req.json().catch(() => ({}))) as { audience?: string; title?: string; body?: string; url?: string; studentIds?: string[] }
  const title = (b.title ?? '').trim().slice(0, 80), body = (b.body ?? '').trim().slice(0, 240)
  if (!title || !body) return NextResponse.json({ error: 'Escreva o título e a mensagem.' }, { status: 400 })
  const url = '/avisos'
  let ids: string[] | null
  if (b.audience === 'me') ids = [user.id]
  else if (b.audience === 'all') ids = null
  else if (b.audience === 'selected') {
    const sel = Array.isArray(b.studentIds) ? b.studentIds.filter((x) => typeof x === 'string').slice(0, 500) : []
    if (!sel.length) return NextResponse.json({ error: 'Escolha pelo menos um aluno.' }, { status: 400 })
    const { data: st } = await supabase.from('students').select('profile_id').in('id', sel)
    ids = (st ?? []).map((x: { profile_id: string | null }) => x.profile_id).filter((x): x is string => !!x)
    if (!ids.length) return NextResponse.json({ error: 'Os alunos escolhidos ainda não têm acesso ao app.' }, { status: 400 })
  } else return NextResponse.json({ error: 'Público inválido.' }, { status: 400 })
  const { error: insErr } = await supabase.from('push_messages').insert({ title, body, audience: b.audience, sent_by: user.id, ...(b.audience === 'selected' ? { recipient_ids: ids } : {}) })
  if (insErr) return NextResponse.json({ error: 'Não foi possível salvar o aviso: ' + insErr.message }, { status: 500 })
  const r = await sendPush(ids, { title, body, url })
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 503 })
  return NextResponse.json(r)
}
