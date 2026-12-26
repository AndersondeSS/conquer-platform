import { TrendingUp } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { StatCard } from '@/components/ui/stat-card'

export default function AlunoEvolucaoPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
          <TrendingUp className="w-6 h-6 text-[var(--gold)]" />
          Minha Evolução
        </h1>
        <p className="text-sm text-[var(--gray-text)] mt-1">Acompanhe seu progresso</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Peso Atual" value="82.5 kg" icon={TrendingUp} change={{ value: -2.3, type: 'positive' }} />
        <StatCard title="% Gordura" value="18.2%" icon={TrendingUp} change={{ value: -1.8, type: 'positive' }} />
        <StatCard title="Massa Muscular" value="35.1 kg" icon={TrendingUp} change={{ value: 1.2, type: 'positive' }} />
        <StatCard title="IMC" value="25.8" icon={TrendingUp} change={{ value: -0.5, type: 'positive' }} />
      </div>

      <Card>
        <h2 className="text-lg font-semibold mb-4">Histórico de Medidas</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--gray-dark)]">
                <th className="pb-3 text-left text-[var(--gray-text)] font-medium">Data</th>
                <th className="pb-3 text-left text-[var(--gray-text)] font-medium">Peso</th>
                <th className="pb-3 text-left text-[var(--gray-text)] font-medium">% Gordura</th>
                <th className="pb-3 text-left text-[var(--gray-text)] font-medium">Massa Muscular</th>
                <th className="pb-3 text-left text-[var(--gray-text)] font-medium">IMC</th>
              </tr>
            </thead>
            <tbody>
              {[
                { date: '15/12/2026', weight: '82.5', fat: '18.2%', muscle: '35.1', bmi: '25.8' },
                { date: '15/11/2026', weight: '84.0', fat: '19.5%', muscle: '34.5', bmi: '26.2' },
                { date: '15/10/2026', weight: '84.8', fat: '20.0%', muscle: '33.9', bmi: '26.5' },
              ].map((r, i) => (
                <tr key={i} className="border-b border-[var(--gray-dark)]/30">
                  <td className="py-3">{r.date}</td>
                  <td className="py-3 font-mono">{r.weight} kg</td>
                  <td className="py-3 font-mono text-[var(--gold)]">{r.fat}</td>
                  <td className="py-3 font-mono">{r.muscle} kg</td>
                  <td className="py-3 font-mono">{r.bmi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
