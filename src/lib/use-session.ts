'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export type AppSession = { userId: string; orgId: string | null; role: string; name: string; email: string }

export function useSupabase() {
  return useMemo(() => createClient(), [])
}

export function useSession() {
  const supabase = useSupabase()
  const [session, setSession] = useState<AppSession | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { if (alive) setReady(true); return }
      const { data: p } = await supabase.from('profiles').select('organization_id, role, full_name').eq('id', user.id).maybeSingle()
      if (alive) {
        setSession({ userId: user.id, orgId: p?.organization_id ?? null, role: p?.role ?? 'student', name: p?.full_name ?? '', email: user.email ?? '' })
        setReady(true)
      }
    })()
    return () => { alive = false }
  }, [supabase])

  return { session, ready, supabase }
}
