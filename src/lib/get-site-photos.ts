import { cacheLife, cacheTag } from 'next/cache'
import { createClient } from '@supabase/supabase-js'
import { withFallbacks, type SitePhotos } from './site-photos'

export async function getSitePhotos(): Promise<SitePhotos> {
  'use cache'
  cacheTag('site-photos')
  cacheLife('hours')

  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    const { data } = await supabase.from('site_settings').select('value').eq('key', 'photos').maybeSingle()
    return withFallbacks(data?.value as Record<string, string> | undefined)
  } catch {
    return withFallbacks(null)
  }
}
