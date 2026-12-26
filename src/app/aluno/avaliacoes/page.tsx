import { ClipboardCheck } from 'lucide-react'
import { Card } from '@/components/ui/card'

export default function AlunoAvaliacoesPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
          <ClipboardCheck className="w-6 h-6 text-[var(--gold)]" />
          Minhas Avaliações
        </h1>
        <p className="text-sm text-[var(--gray-text)] mt-1">Histórico de avaliações físicas</p>
      </div>

      <div className="space-y-4">
        {[
          { date: '15/12/2026', type: 'Completa + Bioimpedância', trainer: 'Jorge Hudson' },
          { date: '15/10/2026', type: 'Avaliação Física', trainer: 'Jorge Hudson' },
          { date: '15/08/2026', type: 'Completa + Bioimpedância', trainer: 'Jorge Hudson' },
        ].map((a, i) => (
          <Card key={i} hover className="cursor-pointer">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-sm">{a.type}</h3>
                <p className="text-xs text-[var(--gray-text)] mt-1">{a.date} · {a.trainer}</p>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-[var(--success)]/20 text-[var(--success)] font-medium">Concluída</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
