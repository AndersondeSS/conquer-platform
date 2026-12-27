import * as webpush from 'web-push'
import { adminClient } from '@/lib/supabase/admin'

export const publicVapidKey = () => process.env.VAPID_PUBLIC_KEY || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ''
export const pushConfigured = () => !!(publicVapidKey() && process.env.VAPID_PRIVATE_KEY)

export type PushPayload = { title: string; body: string; url?: string; tag?: string }

/** Envia a notificação para todos os aparelhos dos usuários indicados (ou de todos, se userIds for null). Remove aparelhos que não existem mais. */
export async function sendPush(userIds: string[] | null, payload: PushPayload) {
  const db = adminClient()
  if (!db) return { ok: false as const, error: 'Falta a chave de administrador no Vercel.' }
  if (!pushConfigured()) return { ok: false as const, error: 'As notificações ainda não foram ativadas (faltam as chaves VAPID no Vercel).' }
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'https://conquer-platform.vercel.app', publicVapidKey(), process.env.VAPID_PRIVATE_KEY!)
  let q = db.from('push_subscriptions').select('id, endpoint, p256dh, auth')
  if (userIds) q = q.in('user_id', userIds.length ? userIds : ['00000000-0000-0000-0000-000000000000'])
  const { data: subs } = await q
  let sent = 0, removed = 0
  const body = JSON.stringify(payload)
  await Promise.all((subs ?? []).map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, { TTL: 60 * 60 * 24 })
      sent++
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode
      if (code === 404 || code === 410) { await db.from('push_subscriptions').delete().eq('id', s.id); removed++ }
    }
  }))
  return { ok: true as const, sent, removed, devices: subs?.length ?? 0 }
}
