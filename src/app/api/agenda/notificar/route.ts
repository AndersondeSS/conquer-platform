import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendPush } from '@/lib/push'
import { when } from '@/lib/agenda'

type Ev = 'pedido' | 'confirmado' | 'recusado' | 'novo'
/** Avisa por notificação no celular: pedido do aluno -> professor; confirmação/recusa/nova aula -> aluno. */
export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  const b = (await req.json().catch(() => ({}))) as { id?: string; event?: Ev }
  if (!b.id || !['pedido', 'confirmado', 'recusado', 'novo'].includes(b.event ?? '')) return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
  const { data: a } = await supabase.from('appointments').select('id, trainer_id, start_time, status, students(full_name, profile_id)').eq('id', b.id).maybeSingle()
  if (!a) return NextResponse.json({ error: 'Aula não encontrada.' }, { status: 404 })
  const st = (Array.isArray(a.students) ? a.students[0] : a.students) as { full_name: string | null; profile_id: string | null } | null
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  const staff = !!p && ['owner', 'admin', 'trainer', 'staff'].includes(p.role)
  if (b.event === 'pedido') {
    if (staff || st?.profile_id !== user.id || a.status !== 'requested') return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
    const r = await sendPush([a.trainer_id], { title: 'Novo pedido de aula', body: `${st?.full_name ?? 'Aluno'} pediu ${when(a.start_time)}.`, url: '/admin/agenda', tag: 'agenda-pedido' })
    return NextResponse.json(r)
  }
  if (!staff) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })
  if (!st?.profile_id) return NextResponse.json({ ok: false, error: 'O aluno ainda não tem acesso ao app.' })
  const t = { confirmado: ['Aula confirmada ✅', `Sua aula de ${when(a.start_time)} foi confirmada.`], recusado: ['Aula não confirmada', `Não deu para confirmar ${when(a.start_time)}. Escolha outro horário na Agenda.`], novo: ['Aula agendada', `Sua aula foi agendada para ${when(a.start_time)}.`] }[b.event as Exclude<Ev, 'pedido'>]
  const r = await sendPush([st.profile_id], { title: t[0], body: t[1], url: '/aluno/agenda', tag: 'agenda-' + a.id })
  return NextResponse.json(r)
}
