import { ClipboardCheck, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

const mockAssessments = [
  { student: 'Carlos Silva', type: 'Completa + Bioimpedância', date: '15/12/2026', status: 'completed', bodyFat: '18.2%', muscle: '35.1 kg' },
  { student: 'Ana Beatriz', type: 'Avaliação Física', date: '12/12/2026', status: 'completed', bodyFat: '24.5%', muscle: '28.3 kg' },
  { student: 'Pedro Henrique', type: 'Bioimpedância', date: '20/12/2026', status: 'pending', bodyFat: '—', muscle: '—' },
  { student: 'Fernanda Lima', type: 'Completa + Bioimpedância', date: '10/12/2026', status: 'completed', bodyFat: '21.8%', muscle: '30.2 kg' },
  { student: 'Mariana Costa', type: 'Avaliação Física', date: '08/12/2026', status: 'completed', bodyFat: '26.1%', muscle: '26.9 kg' },
]

export default function AvaliacoesPage() {
  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
            <ClipboardCheck className="w-6 h-6 text-[var(--gold)]" />
            Avaliações Físicas
          </h1>
          <p className="text-sm text-[var(--gray-text)] mt-1">{mockAssessments.length} avaliações realizadas</p>
        </div>
        <Button className="rounded-lg gap-2">
          <Plus className="w-4 h-4" />
          Nova Avaliação
        </Button>
      </div>

      <div className="relative mb-6">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--gray-text)]" />
        <input type="text" placeholder="Buscar aluno..." className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg pl-10 pr-4 py-3 text-sm placeholder:text-[var(--gray-text)]/50" />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-[var(--gray-dark)]">
              <th className="pb-3 text-[var(--gray-text)] font-medium">Aluno</th>
              <th className="pb-3 text-[var(--gray-text)] font-medium">Tipo</th>
              <th className="pb-3 text-[var(--gray-text)] font-medium">Data</th>
              <th className="pb-3 text-[var(--gray-text)] font-medium">% Gordura</th>
              <th className="pb-3 text-[var(--gray-text)] font-medium">Massa Muscular</th>
              <th className="pb-3 text-[var(--gray-text)] font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {mockAssessments.map((a, i) => (
              <tr key={i} className="border-b border-[var(--gray-dark)]/30 hover:bg-[var(--graphite)]/50 cursor-pointer transition-colors">
                <td className="py-4 font-medium">{a.student}</td>
                <td className="py-4 text-[var(--gray-text)]">{a.type}</td>
                <td className="py-4 text-[var(--gray-text)]">{a.date}</td>
                <td className="py-4 font-mono text-[var(--gold)]">{a.bodyFat}</td>
                <td className="py-4 font-mono">{a.muscle}</td>
                <td className="py-4">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    a.status === 'completed' ? 'bg-[var(--success)]/20 text-[var(--success)]' : 'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {a.status === 'completed' ? 'Concluída' : 'Pendente'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
