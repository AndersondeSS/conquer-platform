import { TZ, isoToManaus, manausToISO } from '@/lib/format'

/** Horários de atendimento: chave = dia da semana (0 = domingo ... 6 = sábado), valor = [abre, fecha] ou null */
export type Hours = Record<string, [string, string] | null>
export type AgendaConfig = { slot_minutes: number; min_notice_hours: number; hours: Hours }
export const DEFAULT_AGENDA: AgendaConfig = {
  slot_minutes: 60, min_notice_hours: 2,
  hours: { '0': ['09:00', '13:00'], '1': ['06:00', '22:00'], '2': ['06:00', '22:00'], '3': ['06:00', '22:00'], '4': ['06:00', '22:00'], '5': ['06:00', '22:00'], '6': ['08:00', '14:00'] },
}
export const DIAS_LONGOS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
const fromMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** Horários de início possíveis em um dia (YYYY-MM-DD) */
export function slotsOfDay(date: string, cfg: AgendaConfig): string[] {
  const dow = new Date(date + 'T12:00:00').getDay()
  const h = cfg.hours[String(dow)]
  if (!h) return []
  const out: string[] = []
  for (let m = toMin(h[0]); m + cfg.slot_minutes <= toMin(h[1]); m += cfg.slot_minutes) out.push(fromMin(m))
  return out
}
export const slotISO = (date: string, time: string) => manausToISO(date, time)

export function when(iso: string) {
  const d = new Date(iso)
  const dia = d.toLocaleDateString('pt-BR', { timeZone: TZ, weekday: 'long' })
  const data = d.toLocaleDateString('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit' })
  return `${dia}, ${data} às ${isoToManaus(iso).time}`
}

const firstName = (n: string | null | undefined) => (n ?? '').trim().split(/\s+/)[0] || 'aluno'

export const msgPedidoParaProfessor = (aluno: string | null, iso: string) => `Olá, Jorge! Aqui é ${firstName(aluno)}. Pedi uma aula pelo app para ${when(iso)}. Pode confirmar? 💪`
export const msgConfirmado = (aluno: string | null, iso: string) => `Olá, ${firstName(aluno)}! Sua aula de ${when(iso)} está confirmada. Te espero! 💪 — CONQUER FIT`
export const msgRecusado = (aluno: string | null, iso: string) => `Olá, ${firstName(aluno)}! Não consegui confirmar a aula de ${when(iso)}. Podemos escolher outro horário? Veja os horários livres no app, em Agenda. — CONQUER FIT`
export const msgNovaAula = (aluno: string | null, iso: string) => `Olá, ${firstName(aluno)}! Agendei sua aula para ${when(iso)}. Qualquer imprevisto, me avise! 💪 — CONQUER FIT`
export const msgLembrete = (aluno: string | null, iso: string) => `Oi, ${firstName(aluno)}! Lembrando da sua aula: ${when(iso)}. Até lá! 💪 — CONQUER FIT`

export const waDigitsBR = (phone: string | null | undefined) => {
  const d = (phone ?? '').replace(/\D/g, '').replace(/^55/, '')
  return d.length >= 10 ? '55' + d : ''
}
export const waTo = (phone: string | null | undefined, text: string) => { const d = waDigitsBR(phone); return d ? `https://wa.me/${d}?text=${encodeURIComponent(text)}` : '' }
