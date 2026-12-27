import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { adminClient, tempPassword, NOT_CONFIGURED } from '@/lib/supabase/admin'

const STAFF = ['owner', 'admin', 'trainer', 'staff']

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  const { data: me } = await supabase.from('profiles').select('role, is_active').eq('id', user.id).maybeSingle()
  if (!me || me.is_active === false || !STAFF.includes(me.role)) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })

  const admin = adminClient()
  if (!admin) return NextResponse.json({ error: NOT_CONFIGURED, disabled: true }, { status: 503 })

  const body = await req.json().catch(() => ({}))
  let email = String(body.email ?? '').trim().toLowerCase()
  let name = String(body.full_name ?? '').trim()
  const role = String(body.role ?? 'student')
  const studentId = body.student_id ? String(body.student_id) : null

  if (!['student', 'admin', 'trainer', 'staff'].includes(role)) return NextResponse.json({ error: 'Permissão inválida.' }, { status: 400 })
  if (role !== 'student' && !['owner', 'admin'].includes(me.role)) return NextResponse.json({ error: 'Só administradores podem criar usuários da equipe.' }, { status: 403 })

  if (studentId) {
    const { data: st } = await supabase.from('students').select('id, full_name, email, profile_id').eq('id', studentId).maybeSingle()
    if (!st) return NextResponse.json({ error: 'Aluno não encontrado.' }, { status: 404 })
    if (st.profile_id) return NextResponse.json({ error: 'Este aluno já tem acesso.' }, { status: 409 })
    email = email || (st.email ?? '').toLowerCase()
    name = name || st.full_name || ''
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: 'Informe um e-mail válido.' }, { status: 400 })
  if (!name) return NextResponse.json({ error: 'Informe o nome.' }, { status: 400 })

  const password = tempPassword()
  const { data: created, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } })
  if (error || !created.user) {
    const msg = error?.message ?? ''
    const dup = /already|registered|exists/i.test(msg)
    const badKey = error?.status === 401 || error?.status === 403 || /api key|jwt|unauthor|not allowed/i.test(msg)
    const text = dup ? 'Já existe um acesso com este e-mail.'
      : badKey ? 'A chave de administrador salva no Vercel foi recusada pelo Supabase. Confira se é a chave secreta (service_role) correta.'
      : `Não foi possível criar o acesso. (${msg || 'erro desconhecido'})`
    return NextResponse.json({ error: text }, { status: dup ? 409 : 500 })
  }
  const uid = created.user.id

  // o gatilho do banco cria o perfil como "student"; ajustamos permissão e vínculo
  const { data: prof } = await admin.from('profiles').select('organization_id').eq('id', uid).maybeSingle()
  const { data: myOrg } = await admin.from('profiles').select('organization_id').eq('id', user.id).maybeSingle()
  const patch: Record<string, unknown> = { full_name: name }
  if (role !== 'student') patch.role = role
  if (!prof?.organization_id && myOrg?.organization_id) patch.organization_id = myOrg.organization_id
  await admin.from('profiles').update(patch).eq('id', uid)
  if (studentId) await admin.from('students').update({ profile_id: uid, email }).eq('id', studentId)

  return NextResponse.json({ ok: true, email, password, user_id: uid })
}
