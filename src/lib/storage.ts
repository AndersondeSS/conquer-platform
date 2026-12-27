import type { SupabaseClient } from '@supabase/supabase-js'

export function safeName(n: string) {
  return n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '_')
}

export async function signedMap(supabase: SupabaseClient, bucket: string, paths: string[]) {
  const out: Record<string, string> = {}
  if (!paths.length) return out
  const { data } = await supabase.storage.from(bucket).createSignedUrls(paths, 3600)
  data?.forEach((d) => { if (d.path && d.signedUrl) out[d.path] = d.signedUrl })
  return out
}
