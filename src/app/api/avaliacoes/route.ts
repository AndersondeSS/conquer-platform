import { NextResponse, type NextRequest } from 'next/server'
import { createHash } from 'crypto'
import { createClient } from '@/lib/supabase/server'
import { adminClient } from '@/lib/supabase/admin'

const DAILY_LIMIT = 3

export async function POST(req: NextRequest) {
  const b = (await req.json().catch(() => ({}))) as { name?: string; rating?: number; comment?: string; site?: string; t?: number }
  // robôs: preenchem o campo escondido ou enviam rápido demais
  if (b.site) return NextResponse.json({ ok: true })
  if (typeof b.t === 'number' && Date.now() - b.t < 3000) return NextResponse.json({ error: 'Espere alguns segundos e envie de novo.' }, { status: 429 })
  const name = (b.name ?? '').replace(/\s+/g, ' ').trim()
  const comment = (b.comment ?? '').trim()
  const rating = Number(b.rating)
  if (name.length < 2 || name.length > 60) return NextResponse.json({ error: 'Informe seu nome (até 60 letras).' }, { status: 400 })
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return NextResponse.json({ error: 'Escolha de 1 a 5 estrelas.' }, { status: 400 })
  if (comment.length < 10 || comment.length > 600) return NextResponse.json({ error: 'Escreva o comentário com 10 a 600 letras.' }, { status: 400 })
  if (/https?:\/\/|www\./i.test(comment)) return NextResponse.json({ error: 'Não é possível enviar links no comentário.' }, { status: 400 })

  const db = adminClient()
  if (!db) return NextResponse.json({ error: 'O envio de avaliações ainda não está disponível.' }, { status: 503 })

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'sem-ip'
  const ipHash = createHash('sha256').update(`conquer:${ip}`).digest('hex')
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  const { count } = await db.from('site_review_limits').select('id', { count: 'exact', head: true }).eq('ip_hash', ipHash).gte('created_at', since)
  if ((count ?? 0) >= DAILY_LIMIT) return NextResponse.json({ error: 'Você já enviou avaliações hoje. Tente novamente amanhã.' }, { status: 429 })

  // aluno logado é marcado como "Aluno"
  let source: 'aluno' | 'visitante' = 'visitante'
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
      if (p?.role === 'student') source = 'aluno'
    }
  } catch { /* segue como visitante */ }

  const { error } = await db.from('site_reviews').insert({ author_name: name, rating, comment, source, status: 'pending' })
  if (error) return NextResponse.json({ error: 'Não foi possível enviar agora. Tente de novo.' }, { status: 500 })
  await db.from('site_review_limits').insert({ ip_hash: ipHash })
  return NextResponse.json({ ok: true })
}
