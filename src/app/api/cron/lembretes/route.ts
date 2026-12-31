import { NextResponse, type NextRequest } from 'next/server'
import { adminClient } from '@/lib/supabase/admin'
import { sendPush } from '@/lib/push'
import { addDays, manausToISO, todayISO } from '@/lib/format'
import { when } from '@/lib/agenda'

/** Lembrete de aula por notificação no celular. Chamado pelo agendador do Vercel (vercel.json). */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 })
  const db = adminClient()
  if (!db) return NextResponse.json({ error: 'Falta a chave de administrador.' }, { status: 503 })
  const quando = req.nextUrl.searchParams.get('quando') === 'hoje' ? 'hoje' : 'amanha'
  const dia = quando === 'hoje' ? todayISO() : addDays(todayISO(), 1)
  const { data } = await db.from('appointments').select('id, start_time, students(full_name, profile_id)').in('status', ['scheduled', 'confirmed']).gte('start_time', manausToISO(dia, '00:00')).lt('start_time', manausToISO(addDays(dia, 1), '00:00'))
  let sent = 0
  for (const a of data ?? []) {
    const st = (Array.isArray(a.students) ? a.students[0] : a.students) as { profile_id: string | null } | null
    if (!st?.profile_id) continue
    const r = await sendPush([st.profile_id], { title: quando === 'hoje' ? 'Sua aula é hoje 💪' : 'Aula amanhã', body: `Lembrete: ${when(a.start_time)}.`, url: '/aluno/agenda', tag: 'lembrete-' + a.id })
    if (r.ok) sent += r.sent
  }
  return NextResponse.json({ ok: true, aulas: data?.length ?? 0, enviadas: sent })
}
