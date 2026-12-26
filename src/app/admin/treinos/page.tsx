import { Dumbbell, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

const mockPlans = [
  { name: 'Hipertrofia — Carlos Silva', split: 'ABCDE', status: 'active', exercises: 32, created: '01/12/2026' },
  { name: 'Emagrecimento — Ana Beatriz', split: 'ABC', status: 'active', exercises: 18, created: '10/12/2026' },
  { name: 'Funcional — Mariana Costa', split: 'AB', status: 'active', exercises: 14, created: '15/12/2026' },
  { name: 'Reabilitação — Pedro Henrique', split: 'ABC', status: 'draft', exercises: 12, created: '20/12/2026' },
]

export default function TreinosPage() {
  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
            <Dumbbell className="w-6 h-6 text-[var(--gold)]" />
            Treinos
          </h1>
          <p className="text-sm text-[var(--gray-text)] mt-1">Programas de treino dos alunos</p>
        </div>
        <Button className="rounded-lg gap-2">
          <Plus className="w-4 h-4" />
          Novo Treino
        </Button>
      </div>

      <div className="relative mb-6">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-text)]" />
        <input
          type="text"
          placeholder="Buscar treino ou aluno..."
          className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg pl-10 pr-4 py-3 text-sm placeholder:text-[var(--gray-text)]/50"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {mockPlans.map((plan, i) => (
          <Card key={i} hover>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-semibold text-sm">{plan.name}</h3>
                <p className="text-xs text-[var(--gray-text)] mt-1">Criado em {plan.created}</p>
              </div>
              <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                plan.status === 'active' 
                  ? 'bg-[var(--success)]/20 text-[var(--success)]' 
                  : 'bg-[var(--gray-text)]/20 text-[var(--gray-text)]'
              }`}>
                {plan.status === 'active' ? 'Ativo' : 'Rascunho'}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs text-[var(--gray-text)]">
              <span className="flex items-center gap-1">
                <span className="text-[var(--gold)] font-mono font-bold">{plan.split}</span> split
              </span>
              <span>{plan.exercises} exercícios</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
