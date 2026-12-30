'use client'

import { useEffect, useState } from 'react'
import { useSupabase } from '@/lib/use-session'

export type Me = { id: string; full_name: string | null; email: string | null; phone: string | null; goal: string | null; avatar_path: string | null; status: string; gender?: string | null; access_locked?: boolean | null; access_lock_reason?: string | null; plans: { name: string } | null }

/** Registro do aluno logado (RLS já restringe ao próprio) */
export function useStudent() {
  const supabase = useSupabase()
  const [me, setMe] = useState<Me | null>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    supabase.from('students').select('id, full_name, email, phone, goal, avatar_path, status, gender, access_locked, access_lock_reason, plans(name)').limit(1).maybeSingle().then(({ data }) => { setMe(data as unknown as Me); setReady(true) })
  }, [supabase])
  return { me, ready, supabase }
}
