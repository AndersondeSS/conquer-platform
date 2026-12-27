import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { adminClient, tempPassword, NOT_CONFIGURED } from '@/lib/supabase/admin'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  const { data: me } = await supabase.from('profiles').select('role, is_active').eq('id', user.id).maybeSingle()
  if (!me || me.is_active === false || !['owner', 'admin', 'trainer', 'staff'].includes(me.role)) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })

  const admin = adminClient()
  if (!admin) return NextResponse.json({ error: NOT_CONFIGURED, disabled: true }, { status: 503 })

  const { user_id } = await req.json().catch(() => ({}))
  if (!user_id) return NextResponse.json({ error: 'Usuário não informado.' }, { status: 400 })
  const { data: target } = await admin.from('profiles').select('role').eq('id', user_id).maybeSingle()
  if (!target) return NextResponse.json({ error: 'Usuário não encontrado.' }, { status: 404 })
  if (target.role === 'owner' && user_id !== user.id) return NextResponse.json({ error: 'A senha do proprietário só ele pode alterar.' }, { status: 403 })
  if (target.role !== 'student' && !['owner', 'admin'].includes(me.role)) return NextResponse.json({ error: 'Só administradores podem redefinir senhas da equipe.' }, { status: 403 })

  const password = tempPassword()
  const { error } = await admin.auth.admin.updateUserById(user_id, { password })
  if (error) return NextResponse.json({ error: 'Não foi possível redefinir a senha.' }, { status: 500 })
  return NextResponse.json({ ok: true, password })
}
