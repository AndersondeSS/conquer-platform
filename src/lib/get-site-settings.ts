import { cacheLife, cacheTag } from 'next/cache'
import { createClient } from '@supabase/supabase-js'
import { DEFAULT_CONTACT, DEFAULT_FEATURES, DEFAULT_FOCUS, DEFAULT_THEME, type Contact, type Features, type FocusMap, type Theme } from './site-config'

export type SiteSettings = { contact: Contact; theme: Theme; features: Features; focus: FocusMap }

export async function getSiteSettings(): Promise<SiteSettings> {
  'use cache'
  cacheTag('site-settings')
  cacheLife('hours')
  const out: SiteSettings = { contact: DEFAULT_CONTACT, theme: DEFAULT_THEME, features: DEFAULT_FEATURES, focus: {} }
  try {
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
    const { data } = await supabase.from('site_settings').select('key, value').in('key', ['contact', 'theme', 'features', 'photo_focus'])
    for (const r of data ?? []) {
      if (r.key === 'contact') out.contact = { ...DEFAULT_CONTACT, ...(r.value as Partial<Contact>) }
      if (r.key === 'theme') out.theme = { ...DEFAULT_THEME, ...(r.value as Partial<Theme>) }
      if (r.key === 'features') out.features = { ...DEFAULT_FEATURES, ...(r.value as Partial<Features>) }
      if (r.key === 'photo_focus') out.focus = r.value as FocusMap
    }
  } catch { /* usa padrões */ }
  void DEFAULT_FOCUS
  return out
}
