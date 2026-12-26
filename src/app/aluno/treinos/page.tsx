import { Dumbbell, ChevronRight } from 'lucide-react'
import { Card } from '@/components/ui/card'

const mockWorkout = {
  name: 'Hipertrofia — Fase 2',
  split: 'ABCDE',
  currentDay: 'Treino A — Peito e Tríceps',
  exercises: [
    { name: 'Supino Reto com Barra', sets: 4, reps: '8-10', rest: '90s', load: '80 kg' },
    { name: 'Supino Inclinado com Halteres', sets: 4, reps: '10-12', rest: '75s', load: '32 kg' },
    { name: 'Crucifixo na Máquina', sets: 3, reps: '12-15', rest: '60s', load: '50 kg' },
    { name: 'Cross Over', sets: 3, reps: '12-15', rest: '60s', load: '25 kg' },
    { name: 'Tríceps Corda', sets: 4, reps: '10-12', rest: '60s', load: '30 kg' },
    { name: 'Tríceps Francês', sets: 3, reps: '10-12', rest: '60s', load: '14 kg' },
  ]
}

export default function AlunoTreinosPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
          <Dumbbell className="w-6 h-6 text-[var(--gold)]" />
          Meus Treinos
        </h1>
        <p className="text-sm text-[var(--gray-text)] mt-1">{mockWorkout.name} · Split {mockWorkout.split}</p>
      </div>

      {/* Split selector */}
      <div className="flex gap-2 mb-6">
        {['A', 'B', 'C', 'D', 'E'].map((letter, i) => (
          <button key={letter} className={`w-12 h-12 rounded-lg font-bold text-sm transition-all ${
            i === 0 ? 'bg-[var(--gold)] text-black' : 'bg-[var(--graphite)] text-[var(--gray-text)] border border-[var(--gray-dark)] hover:border-[var(--gold)]/30'
          }`}>{letter}</button>
        ))}
      </div>

      <h2 className="text-lg font-semibold mb-4">{mockWorkout.currentDay}</h2>

      <div className="space-y-3">
        {mockWorkout.exercises.map((ex, i) => (
          <Card key={i} hover className="cursor-pointer">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-sm">{ex.name}</h3>
                <div className="flex items-center gap-3 mt-1 text-xs text-[var(--gray-text)]">
                  <span><span className="text-[var(--gold)] font-mono font-bold">{ex.sets}</span> séries</span>
                  <span><span className="font-mono">{ex.reps}</span> reps</span>
                  <span>⏱ {ex.rest}</span>
                  <span className="text-white font-medium">{ex.load}</span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-[var(--gray-text)]" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
