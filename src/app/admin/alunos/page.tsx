import { Users, Search, Plus, Filter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

const mockStudents = [
  { name: 'Carlos Silva', status: 'active', plan: 'Premium', trainer: 'Jorge Hudson', phone: '(92) 99123-4567', lastSession: '23/12/2026' },
  { name: 'Ana Beatriz', status: 'active', plan: 'Básico', trainer: 'Jorge Hudson', phone: '(92) 99234-5678', lastSession: '22/12/2026' },
  { name: 'Pedro Henrique', status: 'paused', plan: 'Premium', trainer: 'Jorge Hudson', phone: '(92) 99345-6789', lastSession: '15/12/2026' },
  { name: 'Mariana Costa', status: 'active', plan: 'Trimestral', trainer: 'Jorge Hudson', phone: '(92) 99456-7890', lastSession: '24/12/2026' },
  { name: 'Lucas Oliveira', status: 'lead', plan: '—', trainer: '—', phone: '(92) 99567-8901', lastSession: '—' },
  { name: 'Fernanda Lima', status: 'assessment', plan: '—', trainer: 'Jorge Hudson', phone: '(92) 99678-9012', lastSession: '—' },
]

const statusColors: Record<string, string> = {
  active: 'bg-[var(--success)]/20 text-[var(--success)]',
  paused: 'bg-[var(--warning)]/20 text-[var(--warning)]',
  lead: 'bg-[var(--gold)]/20 text-[var(--gold)]',
  assessment: 'bg-blue-500/20 text-blue-400',
  inactive: 'bg-[var(--gray-text)]/20 text-[var(--gray-text)]',
}

const statusLabels: Record<string, string> = {
  active: 'Ativo',
  paused: 'Pausado',
  lead: 'Lead',
  assessment: 'Avaliação',
  inactive: 'Inativo',
}

export default function AlunosPage() {
  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
            <Users className="w-6 h-6 text-[var(--gold)]" />
            Alunos
          </h1>
          <p className="text-sm text-[var(--gray-text)] mt-1">{mockStudents.length} cadastrados</p>
        </div>
        <Button className="rounded-lg gap-2">
          <Plus className="w-4 h-4" />
          Novo Aluno
        </Button>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-text)]" />
          <input
            type="text"
            placeholder="Buscar aluno..."
            className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg pl-10 pr-4 py-3 text-sm placeholder:text-[var(--gray-text)]/50"
          />
        </div>
        <button className="flex items-center gap-2 px-4 py-3 bg-[var(--graphite)] border border-[var(--gray-dark)] rounded-lg text-sm text-[var(--gray-text)] hover:border-[var(--gold)]/30 transition-colors">
          <Filter className="w-4 h-4" />
          Filtros
        </button>
      </div>

      {/* Table */}
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--gray-dark)]">
                <th className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] px-6 py-4">Aluno</th>
                <th className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] px-6 py-4">Status</th>
                <th className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] px-6 py-4 hidden md:table-cell">Plano</th>
                <th className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] px-6 py-4 hidden lg:table-cell">Telefone</th>
                <th className="text-left text-xs uppercase tracking-wider text-[var(--gray-text)] px-6 py-4 hidden lg:table-cell">Última Sessão</th>
              </tr>
            </thead>
            <tbody>
              {mockStudents.map((s, i) => (
                <tr key={i} className="border-b border-[var(--gray-dark)]/50 hover:bg-white/[0.02] transition-colors cursor-pointer">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[var(--gold)]/20 flex items-center justify-center text-sm font-semibold text-[var(--gold)]">
                        {s.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <span className="text-sm font-medium">{s.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColors[s.status]}`}>
                      {statusLabels[s.status]}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-[var(--gray-text)] hidden md:table-cell">{s.plan}</td>
                  <td className="px-6 py-4 text-sm text-[var(--gray-text)] hidden lg:table-cell">{s.phone}</td>
                  <td className="px-6 py-4 text-sm text-[var(--gray-text)] hidden lg:table-cell">{s.lastSession}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
