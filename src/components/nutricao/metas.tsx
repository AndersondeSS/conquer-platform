import { Droplets, Flame } from 'lucide-react'
import { Card } from '@/components/ui/card'

export type Metas = { kcal: number; protein: number; carbs: number; fat: number; water: number; waterTraining: number; weeklyKg?: number | null }

/** Calorias, macros e água do dia */
export function MetasCard({ m }: { m: Metas }) {
  const tot = m.protein * 4 + m.carbs * 4 + m.fat * 9 || 1
  const seg = [
    { k: 'Proteína', g: m.protein, c: 'bg-[var(--gold)]', p: (m.protein * 4) / tot },
    { k: 'Carboidrato', g: m.carbs, c: 'bg-sky-400', p: (m.carbs * 4) / tot },
    { k: 'Gordura', g: m.fat, c: 'bg-orange-400', p: (m.fat * 9) / tot },
  ]
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <Card>
        <p className="text-xs uppercase tracking-wider text-[var(--gray-text)] flex items-center gap-1.5"><Flame className="w-4 h-4 text-[var(--gold)]" />Calorias por dia</p>
        <p className="mt-1 text-4xl font-extrabold font-[family-name:var(--font-heading)]">{m.kcal.toLocaleString('pt-BR')} <span className="text-sm font-semibold text-[var(--gray-text)]">kcal</span></p>
        {m.weeklyKg != null && m.weeklyKg !== 0 && <p className="text-xs text-[var(--gray-text)] mt-1">Projeção aproximada: {m.weeklyKg > 0 ? '+' : ''}{m.weeklyKg.toLocaleString('pt-BR')} kg por semana</p>}
        <div className="mt-4 flex h-2.5 rounded-full overflow-hidden bg-[var(--gray-dark)]">{seg.map((s) => <div key={s.k} className={s.c} style={{ width: `${s.p * 100}%` }} />)}</div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {seg.map((s) => <div key={s.k}><p className="text-lg font-bold">{s.g} g</p><p className="text-[11px] text-[var(--gray-text)] flex items-center justify-center gap-1"><i className={`w-2 h-2 rounded-full ${s.c}`} />{s.k}</p></div>)}
        </div>
      </Card>
      <Card>
        <p className="text-xs uppercase tracking-wider text-[var(--gray-text)] flex items-center gap-1.5"><Droplets className="w-4 h-4 text-sky-400" />Água por dia</p>
        <p className="mt-1 text-4xl font-extrabold font-[family-name:var(--font-heading)]">{(m.water / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} <span className="text-sm font-semibold text-[var(--gray-text)]">litros</span></p>
        <p className="text-xs text-[var(--gray-text)] mt-1">Em dia de treino: {(m.waterTraining / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} L</p>
        <p className="text-xs text-[var(--gray-text)] mt-4">Distribua ao longo do dia; em calor intenso ou suor excessivo, beba um pouco mais.</p>
      </Card>
    </div>
  )
}

export const NUTRI_AVISO = 'Estimativa de metas baseada em fórmulas científicas (Mifflin-St Jeor, ISSN, EFSA). Não substitui avaliação de nutricionista nem é cardápio. Condições de saúde, gestação, uso de medicamentos ou transtornos alimentares exigem acompanhamento profissional.'
