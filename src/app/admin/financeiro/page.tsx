import { DollarSign, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { StatCard } from '@/components/ui/stat-card'

const mockPayments = [
  { student: 'Carlos Silva', plan: 'Premium Mensal', value: 'R$ 350,00', due: '05/01/2027', status: 'paid' },
  { student: 'Ana Beatriz', plan: 'Trimestral', value: 'R$ 900,00', due: '15/01/2027', status: 'pending' },
  { student: 'Fernanda Lima', plan: 'Premium Mensal', value: 'R$ 350,00', due: '10/12/2026', status: 'overdue' },
  { student: 'Pedro Henrique', plan: 'Mensal Básico', value: 'R$ 250,00', due: '01/01/2027', status: 'paid' },
  { student: 'Mariana Costa', plan: 'Premium Mensal', value: 'R$ 350,00', due: '20/12/2026', status: 'overdue' },
  { student: 'Lucas Oliveira', plan: 'Mensal Básico', value: 'R$ 250,00', due: '01/01/2027', status: 'pending' },
]

export default function FinanceiroPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
          <DollarSign className="w-6 h-6 text-[var(--gold)]" />
          Financeiro
        </h1>
        <p className="text-sm text-[var(--gray-text)] mt-1">Gestão de pagamentos e planos</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Receita Mensal" value="R$ 4.200" icon={DollarSign} change={{ value: 12, type: 'positive' }} />
        <StatCard title="A Receber" value="R$ 1.500" icon={TrendingUp} change={{ value: 3, type: 'neutral' }} />
        <StatCard title="Em Atraso" value="R$ 700" icon={TrendingDown} change={{ value: 2, type: 'negative' }} />
        <StatCard title="Alertas" value="2" icon={AlertTriangle} change={{ value: 2, type: 'negative' }} />
      </div>

      <Card>
        <h2 className="text-lg font-semibold mb-4">Pagamentos</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-[var(--gray-dark)]">
                <th className="pb-3 text-[var(--gray-text)] font-medium">Aluno</th>
                <th className="pb-3 text-[var(--gray-text)] font-medium">Plano</th>
                <th className="pb-3 text-[var(--gray-text)] font-medium">Valor</th>
                <th className="pb-3 text-[var(--gray-text)] font-medium">Vencimento</th>
                <th className="pb-3 text-[var(--gray-text)] font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {mockPayments.map((p, i) => (
                <tr key={i} className="border-b border-[var(--gray-dark)]/30 hover:bg-[var(--graphite)]/50 cursor-pointer transition-colors">
                  <td className="py-4 font-medium">{p.student}</td>
                  <td className="py-4 text-[var(--gray-text)]">{p.plan}</td>
                  <td className="py-4 font-mono text-[var(--gold)]">{p.value}</td>
                  <td className="py-4 text-[var(--gray-text)]">{p.due}</td>
                  <td className="py-4">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                      p.status === 'paid' ? 'bg-[var(--success)]/20 text-[var(--success)]' :
                      p.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      {p.status === 'paid' ? 'Pago' : p.status === 'pending' ? 'Pendente' : 'Em Atraso'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
