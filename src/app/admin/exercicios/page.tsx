import { Library, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

const muscleGroups = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Pernas', 'Glúteos', 'Abdômen', 'Cardio']

const mockExercises = [
  { name: 'Supino Reto com Barra', group: 'Peito', equipment: 'Barra' },
  { name: 'Puxada Frontal', group: 'Costas', equipment: 'Cabo' },
  { name: 'Agachamento Livre', group: 'Pernas', equipment: 'Barra' },
  { name: 'Desenvolvimento com Halteres', group: 'Ombros', equipment: 'Halteres' },
  { name: 'Rosca Direta', group: 'Bíceps', equipment: 'Barra' },
  { name: 'Tríceps Corda', group: 'Tríceps', equipment: 'Cabo' },
  { name: 'Leg Press 45°', group: 'Pernas', equipment: 'Máquina' },
  { name: 'Remada Curvada', group: 'Costas', equipment: 'Barra' },
  { name: 'Hip Thrust', group: 'Glúteos', equipment: 'Barra' },
]

export default function ExerciciosPage() {
  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
            <Library className="w-6 h-6 text-[var(--gold)]" />
            Biblioteca de Exercícios
          </h1>
          <p className="text-sm text-[var(--gray-text)] mt-1">{mockExercises.length} exercícios cadastrados</p>
        </div>
        <Button className="rounded-lg gap-2">
          <Plus className="w-4 h-4" />
          Novo Exercício
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button className="px-3 py-1.5 text-xs font-medium bg-[var(--gold)] text-black rounded-full">Todos</button>
        {muscleGroups.map((g) => (
          <button key={g} className="px-3 py-1.5 text-xs font-medium bg-[var(--graphite)] text-[var(--gray-text)] border border-[var(--gray-dark)] rounded-full hover:border-[var(--gold)]/30 hover:text-white transition-colors">
            {g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {mockExercises.map((ex, i) => (
          <Card key={i} hover className="cursor-pointer">
            <div className="aspect-video bg-[var(--gray-dark)] rounded-lg mb-4 flex items-center justify-center">
              <Library className="w-8 h-8 text-[var(--gray-text)]/30" />
            </div>
            <h3 className="font-semibold text-sm mb-2">{ex.name}</h3>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-0.5 bg-[var(--gold)]/10 text-[var(--gold)] rounded">{ex.group}</span>
              <span className="text-xs text-[var(--gray-text)]">{ex.equipment}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
