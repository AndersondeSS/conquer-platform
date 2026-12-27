import { NextResponse } from 'next/server'
import * as webpush from 'web-push'
import { createClient } from '@/lib/supabase/server'

/** Gera um par de chaves para as notificações. Só administrador. As chaves aparecem apenas na tela de quem pediu. */
export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!p || !['owner', 'admin'].includes(p.role)) return NextResponse.json({ error: 'Só o administrador pode gerar as chaves.' }, { status: 403 })
  const k = webpush.generateVAPIDKeys()
  return NextResponse.json({ publicKey: k.publicKey, privateKey: k.privateKey }, { headers: { 'cache-control': 'no-store' } })
}
