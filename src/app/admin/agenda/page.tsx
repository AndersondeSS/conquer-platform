import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { Card } from '@/components/ui/card'

const timeSlots = ['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00']
const days = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

const mockEvents: Record<string, { time: string; name: string; type: string }[]> = {
  'Seg': [
    { time: '08:00', name: 'Carlos S.', type: 'Treino' },
    { time: '09:00', name: 'Ana B.', type: 'Avaliação' },
    { time: '17:00', name: 'Fernanda L.', type: 'Treino' },
  ],
  'Ter': [
    { time: '07:00', name: 'Pedro H.', type: 'Treino' },
    { time: '10:00', name: 'Mariana C.', type: 'Treino' },
  ],
  'Qua': [
    { time: '08:00', name: 'Carlos S.', type: 'Treino' },
    { time: '14:00', name: 'Ana B.', type: 'Treino' },
    { time: '18:00', name: 'Lucas O.', type: 'Avaliação' },
  ],
  'Qui': [
    { time: '07:00', name: 'Pedro H.', type: 'Treino' },
    { time: '09:00', name: 'Fernanda L.', type: 'Treino' },
  ],
  'Sex': [
    { time: '08:00', name: 'Carlos S.', type: 'Treino' },
    { time: '10:00', name: 'Mariana C.', type: 'Treino' },
    { time: '16:00', name: 'Ana B.', type: 'Treino' },
  ],
}

export default function AgendaPage() {
  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
            <Calendar className="w-6 h-6 text-[var(--gold)]" />
            Agenda
          </h1>
          <p className="text-sm text-[var(--gray-text)] mt-1">Semana de 23 a 28 de Dezembro, 2026</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 hover:bg-[var(--graphite)] rounded-lg transition-colors">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button className="px-4 py-2 text-sm font-medium bg-[var(--graphite)] border border-[var(--gray-dark)] rounded-lg">
            Hoje
          </button>
          <button className="p-2 hover:bg-[var(--graphite)] rounded-lg transition-colors">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <div className="min-w-[700px]">
            {/* Header */}
            <div className="grid grid-cols-7 border-b border-[var(--gray-dark)]">
              <div className="p-3 text-xs text-[var(--gray-text)]" />
              {days.map((d) => (
                <div key={d} className="p-3 text-center text-xs uppercase tracking-wider text-[var(--gray-text)] font-medium border-l border-[var(--gray-dark)]">
                  {d}
                </div>
              ))}
            </div>

            {/* Time grid */}
            {timeSlots.map((time) => (
              <div key={time} className="grid grid-cols-7 border-b border-[var(--gray-dark)]/30 min-h-[48px]">
                <div className="p-2 text-xs text-[var(--gray-text)] font-mono flex items-start justify-end pr-3">
                  {time}
                </div>
                {days.map((day) => {
                  const event = mockEvents[day]?.find((e) => e.time === time)
                  return (
                    <div key={day} className="border-l border-[var(--gray-dark)]/30 p-1">
                      {event && (
                        <div className={`px-2 py-1.5 rounded text-xs cursor-pointer transition-colors ${
                          event.type === 'Avaliação'
                            ? 'bg-blue-500/20 text-blue-400 hover:bg-blue-500/30'
                            : 'bg-[var(--gold)]/10 text-[var(--gold)] hover:bg-[var(--gold)]/20'
                        }`}>
                          <p className="font-medium truncate">{event.name}</p>
                          <p className="opacity-70">{event.type}</p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  )
}
