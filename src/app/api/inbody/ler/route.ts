import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { extractionKeys } from '@/lib/inbody'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 })
  const { data: p } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
  if (!p || !['owner', 'admin', 'trainer', 'staff'].includes(p.role)) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 })

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'A leitura automática ainda não foi ativada: falta a chave ANTHROPIC_API_KEY no Vercel (Settings → Environment Variables). O arquivo foi guardado; você pode preencher os campos manualmente por enquanto.', disabled: true }, { status: 503 })

  const form = await req.formData()
  const file = form.get('file')
  if (!(file instanceof File)) return NextResponse.json({ error: 'Envie a imagem do laudo.' }, { status: 400 })
  if (file.size > 4_000_000) return NextResponse.json({ error: 'Imagem muito grande.' }, { status: 413 })
  const mime = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ? file.type : 'image/jpeg'
  const b64 = Buffer.from(await file.arrayBuffer()).toString('base64')

  const keys = extractionKeys().join(', ')
  const prompt = `Esta imagem é um laudo de bioimpedância InBody em português. Extraia TODOS os valores numéricos exatamente como impressos e responda SOMENTE com um objeto JSON (sem texto extra, sem markdown), usando exatamente estas chaves: ${keys}.

Regras:
- Números como número JSON com ponto decimal (ex.: 61.9). Campo ausente ou ilegível = null. Nunca invente valores.
- date = data do exame em AAAA-MM-DD. sex = "F" ou "M". exam_id = o ID impresso. age = idade. height = altura em cm.
- Para cada métrica, a chave simples é o valor medido e "__min"/"__max" é a faixa normal entre parênteses (ex.: Água Corporal Total 32.8 (25.0~30.6) => tbw=32.8, tbw__min=25.0, tbw__max=30.6).
- Mapeamento: tbw=Água Corporal Total (L); protein=Proteína; minerals=Minerais; fat_mass=Massa de Gordura; weight=Peso; muscle_mass=Massa Muscular Esquelética; lean_mass=Massa Livre de Gordura; bmi=IMC; body_fat_pct=PGC; bmr=Taxa Metabólica Basal; whr=Relação Cintura-Quadril; visceral=Nível de Gordura Visceral; obesity_degree=Grau de Obesidade; score=Pontuação InBody (sem faixa); ideal_weight=Peso Ideal; weight_control=Controle de Peso; fat_control=Controle de Gordura; muscle_control=Controle Muscular.
- Para IMC e PGC (gráficos de barras sem faixa entre parênteses), use como faixa normal os limites da região "Normal" da escala quando legíveis.
- Segmentos: bd=braço direito, be=braço esquerdo, tr=tronco, pd=perna direita, pe=perna esquerda. ATENÇÃO: no desenho do corpo, o lado rotulado "Esquerdo" fica à esquerda da imagem e "Direito" à direita. sl_* = Análise da Massa Magra Segmentar, sf_* = Análise da Gordura Segmentar; _kg = valor em kg, _pct = porcentagem.
- z20_* e z100_* = impedância (Z) em 20 kHz e 100 kHz nas colunas BD, BE, TR, PD, PE.`

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.INBODY_MODEL || 'claude-sonnet-5-5',
      max_tokens: 4000,
      messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: mime, data: b64 } }, { type: 'text', text: prompt }] }],
    }),
  })
  if (!r.ok) return NextResponse.json({ error: 'Falha ao ler o laudo (' + r.status + ').' }, { status: 502 })
  const j = await r.json()
  const text: string = j.content?.find((c: { type: string }) => c.type === 'text')?.text ?? ''
  const m = text.match(/\{[\s\S]*\}/)
  if (!m) return NextResponse.json({ error: 'Não consegui interpretar o laudo.' }, { status: 502 })
  try {
    const raw = JSON.parse(m[0]) as Record<string, unknown>
    const allowed = new Set(extractionKeys())
    const out: Record<string, string> = {}
    for (const [k, v] of Object.entries(raw)) if (allowed.has(k) && v != null) out[k] = String(v).replace('.', ',').replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1-$2-$3')
    if (typeof raw.date === 'string') out.date = raw.date
    if (typeof raw.exam_id === 'string') out.exam_id = raw.exam_id
    if (typeof raw.sex === 'string') out.sex = raw.sex
    return NextResponse.json({ fields: out })
  } catch {
    return NextResponse.json({ error: 'Resposta inválida na leitura.' }, { status: 502 })
  }
}
