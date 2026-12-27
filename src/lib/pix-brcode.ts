// Gerador do "Pix copia e cola" (BR Code estatico do Banco Central), sem dependencias.

export type PixKeyType = 'cpf' | 'cnpj' | 'telefone' | 'email' | 'aleatoria'

export const KEY_TYPES: { value: PixKeyType; label: string; placeholder: string }[] = [
  { value: 'cpf', label: 'CPF', placeholder: '000.000.000-00' },
  { value: 'cnpj', label: 'CNPJ', placeholder: '00.000.000/0000-00' },
  { value: 'telefone', label: 'Celular', placeholder: '(92) 98458-7740' },
  { value: 'email', label: 'E-mail', placeholder: 'nome@email.com' },
  { value: 'aleatoria', label: 'Chave aleatória', placeholder: '123e4567-e89b-12d3-a456-426614174000' },
]

const onlyDigits = (s: string) => s.replace(/\D/g, '')

/** Devolve a chave no formato aceito pelo Pix, ou null se for invalida para o tipo. */
export function normalizeKey(type: PixKeyType, raw: string): string | null {
  const v = raw.trim()
  if (!v) return null
  if (type === 'cpf') { const d = onlyDigits(v); return d.length === 11 ? d : null }
  if (type === 'cnpj') { const d = onlyDigits(v); return d.length === 14 ? d : null }
  if (type === 'telefone') {
    let d = onlyDigits(v)
    if (d.startsWith('55') && d.length >= 12) d = d.slice(2)
    return d.length === 10 || d.length === 11 ? `+55${d}` : null
  }
  if (type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 77 ? v.toLowerCase() : null
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? v.toLowerCase() : null
}

function field(id: string, value: string) {
  return id + String(value.length).padStart(2, '0') + value
}

/** CRC16/CCITT-FALSE (poly 0x1021, init 0xFFFF), como exige o BR Code. */
export function crc16(str: string): string {
  let crc = 0xffff
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** Nome/cidade: sem acento, maiusculo, so letras/numeros/espaco, com limite do BR Code. */
function clean(s: string, max: number) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max)
}

export type PixInput = { key: string; name: string; city: string; amount?: number; txid?: string }

/** Monta o payload "copia e cola". `key` ja deve estar normalizada (normalizeKey). */
export function buildPixPayload({ key, name, city, amount, txid }: PixInput): string {
  const hasAmount = typeof amount === 'number' && amount > 0
  const tx = (txid ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***'
  const body =
    field('00', '01') +
    field('01', '11') +
    field('26', field('00', 'br.gov.bcb.pix') + field('01', key)) +
    field('52', '0000') +
    field('53', '986') +
    (hasAmount ? field('54', amount!.toFixed(2)) : '') +
    field('58', 'BR') +
    field('59', clean(name, 25) || 'RECEBEDOR') +
    field('60', clean(city, 15) || 'BRASIL') +
    field('62', field('05', tx)) +
    '6304'
  return body + crc16(body)
}
