import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { publicVapidKey, pushConfigured } from '@/lib/push'

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  const { count } = await supabase.from('push_subscriptions').select('id', { count: 'exact', head: true })
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  const staff = !!p && ['owner', 'admin', 'trainer', 'staff'].includes(p.role)
  return NextResponse.json({ configured: pushConfigured(), publicKey: pushConfigured() ? publicVapidKey() : '', devices: staff ? (count ?? 0) : undefined })
}
