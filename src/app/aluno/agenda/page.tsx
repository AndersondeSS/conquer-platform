import { Calendar } from 'lucide-react'
import { Card } from '@/components/ui/card'

export default function AlunoAgendaPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
          <Calendar className="w-6 h-6 text-[var(--gold)]" />
          Minha Agenda
        </h1>
        <p className="text-sm text-[var(--gray-text)] mt-1">Próximos atendimentos</p>
      </div>

      <div className="space-y-4">
        {[
          { day: 'Seg, 29/12', time: '08:00', type: 'Treino', trainer: 'Jorge Hudson' },
          { day: 'Qua, 31/12', time: '08:00', type: 'Treino', trainer: 'Jorge Hudson' },
          { day: 'Sex, 02/01', time: '08:00', type: 'Treino', trainer: 'Jorge Hudson' },
          { day: 'Seg, 05/01', time: '09:00', type: 'Avaliação Física', trainer: 'Jorge Hudson' },
        ].map((a, i) => (
          <Card key={i} hover>
            <div className="flex items-center gap-4">
              <div className="text-center min-w-[80px]">
                <p className="text-sm font-medium">{a.day}</p>
                <p className="text-lg font-bold text-[var(--gold)] font-mono">{a.time}</p>
              </div>
              <div className="border-l border-[var(--gray-dark)] pl-4">
                <h3 className="font-semibold text-sm">{a.type}</h3>
                <p className="text-xs text-[var(--gray-text)]">com {a.trainer}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
