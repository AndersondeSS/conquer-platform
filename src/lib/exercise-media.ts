'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export type ExMedia = {
  id: string; exercise_id: string; media_type: 'image' | 'gif' | 'video'
  role: 'primary' | 'start' | 'end' | 'demonstration' | 'equipment'
  media_url: string | null; storage_path: string | null
  source_name: string; source_url: string | null; author: string | null
  license_name: string | null; license_url: string | null; attribution_text: string | null
  commercial_use_allowed: boolean; modification_allowed: boolean; imported_at: string
  review_status: 'pending' | 'approved' | 'rejected'
  is_primary: boolean; is_temporary: boolean; width: number | null; height: number | null; sort_order: number
}

export const MEDIA_COLS = 'id, exercise_id, media_type, role, media_url, storage_path, source_name, source_url, author, license_name, license_url, attribution_text, commercial_use_allowed, modification_allowed, imported_at, review_status, is_primary, is_temporary, width, height, sort_order'

export const ROLE_LABEL: Record<ExMedia['role'], string> = { primary: 'Imagem', start: 'Posição inicial', end: 'Posição final', demonstration: 'Demonstração', equipment: 'Equipamento' }

/** Endereço público do arquivo: Storage (mídia própria) ou pasta estática do site (ilustrações provisórias) */
export function mediaSrc(m: Pick<ExMedia, 'storage_path' | 'media_url'>): string {
  if (m.storage_path) return createClient().storage.from('exercise-images').getPublicUrl(m.storage_path).data.publicUrl
  return m.media_url ?? ''
}

/**
 * Mídias visíveis de um exercício, em ordem.
 * - rejeitadas nunca aparecem; pendentes só para a equipe (includePending)
 * - se existe mídia própria aprovada, as provisórias deixam de aparecer
 */
export function visibleMedia(list: ExMedia[] | undefined, includePending = false): ExMedia[] {
  const ok = (list ?? []).filter((m) => m.review_status === 'approved' || (includePending && m.review_status === 'pending'))
  const own = ok.filter((m) => !m.is_temporary && m.review_status === 'approved')
  const base = own.length ? own : ok
  return [...base].sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
}

export function primaryMedia(list: ExMedia[] | undefined, includePending = false): ExMedia | null {
  return visibleMedia(list, includePending).find((m) => m.media_type !== 'video') ?? null
}

/** Carrega as mídias. Se a migration 017 ainda não foi executada, devolve vazio sem quebrar a tela. */
export function useExerciseMedia() {
  const supabase = useMemo(() => createClient(), [])
  const [rows, setRows] = useState<ExMedia[]>([])
  const [ready, setReady] = useState(false)
  const [enabled, setEnabled] = useState(true)

  const reload = useCallback(async () => {
    const { data, error } = await supabase.from('exercise_media').select(MEDIA_COLS).order('sort_order').limit(5000)
    if (error) { setEnabled(false); setRows([]) } else { setEnabled(true); setRows((data as unknown as ExMedia[]) ?? []) }
    setReady(true)
  }, [supabase])
  useEffect(() => { reload() }, [reload])

  const byEx = useMemo(() => {
    const m = new Map<string, ExMedia[]>()
    rows.forEach((r) => m.set(r.exercise_id, [...(m.get(r.exercise_id) ?? []), r]))
    return m
  }, [rows])

  return { rows, byEx, ready, enabled, reload, supabase }
}
