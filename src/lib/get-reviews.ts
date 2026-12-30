import { cacheLife, cacheTag } from 'next/cache'
import { createClient } from '@supabase/supabase-js'

export type Review = { id: string; author_name: string; rating: number; comment: string; source: 'aluno' | 'visitante'; created_at: string }

/** Depoimentos aprovados (públicos) e a média das notas. */
export async function getReviews(): Promise<{ items: Review[]; count: number; average: number }> {
  'use cache'
  cacheTag('site-reviews')
  cacheLife('minutes')
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
    const { data } = await supabase.from('site_reviews').select('id, author_name, rating, comment, source, created_at').eq('status', 'approved').order('created_at', { ascending: false }).limit(200)
    const all = (data ?? []) as Review[]
    const average = all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0
    return { items: all.slice(0, 9), count: all.length, average }
  } catch {
    return { items: [], count: 0, average: 0 }
  }
}
