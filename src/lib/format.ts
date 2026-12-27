export const TZ = 'America/Manaus'

export function brl(n: number | string | null | undefined) {
  return Number(n ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function dateBR(s: string | null | undefined) {
  if (!s) return '—'
  const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + 'T12:00:00') : new Date(s)
  return d.toLocaleDateString('pt-BR', { timeZone: TZ })
}

export function timeBR(s: string) {
  return new Date(s).toLocaleTimeString('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })
}

export function dateTimeBR(s: string) {
  return `${dateBR(s)} ${timeBR(s)}`
}

/** Data de hoje (YYYY-MM-DD) no fuso de Manaus */
export function todayISO() {
  return new Date().toLocaleDateString('en-CA', { timeZone: TZ })
}

/** YYYY-MM-DD + HH:mm (horário de Manaus, UTC-4) -> ISO UTC */
export function manausToISO(date: string, time: string) {
  return new Date(`${date}T${time}:00-04:00`).toISOString()
}

/** ISO -> { date: YYYY-MM-DD, time: HH:mm } no fuso de Manaus */
export function isoToManaus(iso: string) {
  const d = new Date(iso)
  return {
    date: d.toLocaleDateString('en-CA', { timeZone: TZ }),
    time: d.toLocaleTimeString('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }),
  }
}

export function addDays(date: string, n: number) {
  const d = new Date(date + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString('en-CA')
}

/** Segunda-feira da semana de uma data */
export function weekStart(date: string) {
  const d = new Date(date + 'T12:00:00')
  const diff = (d.getDay() + 6) % 7
  return addDays(date, -diff)
}

export function slugify(s: string) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
