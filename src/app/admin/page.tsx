import { Users, Dumbbell, Calendar, DollarSign, TrendingUp, UserPlus, AlertCircle, Clock } from 'lucide-react'
import { StatCard } from '@/components/ui/stat-card'
import { Card } from '@/components/ui/card'

export default function AdminDashboard() {
  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">
          Bem-vindo, <span className="text-[var(--gold)]">Jorge</span>
        </h1>
        <p className="text-sm text-[var(--gray-text)] mt-1">
          Visão geral da sua plataforma CONQUER
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Alunos Ativos"
          value={42}
          icon={Users}
          change="+3 este mês"
          changeType="positive"
        />
        <StatCard
          title="Treinos Criados"
          value={128}
          icon={Dumbbell}
          change="12 esta semana"
          changeType="neutral"
        />
        <StatCard
          title="Agenda Hoje"
          value={8}
          icon={Calendar}
          change="2 confirmados"
          changeType="neutral"
        />
        <StatCard
          title="Receita Mensal"
          value="R$ 12.600"
          icon={DollarSign}
          change="+8% vs mês anterior"
          changeType="positive"
        />
      </div>

      {/* Grid de cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Próximos atendimentos */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold font-[family-name:var(--font-heading)]">
              Próximos Atendimentos
            </h2>
            <Clock className="w-4 h-4 text-[var(--gold)]" />
          </div>
          <div className="space-y-3">
            {[
              { time: '08:00', name: 'Carlos Silva', type: 'Treino A — Peito/Tríceps' },
              { time: '09:00', name: 'Ana Beatriz', type: 'Avaliação Física' },
              { time: '10:30', name: 'Pedro Henrique', type: 'Treino C — Pernas' },
              { time: '14:00', name: 'Mariana Costa', type: 'Reavaliação Bioimpedância' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-4 p-3 bg-[var(--gray-dark)]/50 rounded-lg">
                <span className="text-sm font-mono text-[var(--gold)] w-14">{item.time}</span>
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-[var(--gray-text)]">{item.type}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Ações rápidas */}
        <Card>
          <h2 className="text-lg font-semibold font-[family-name:var(--font-heading)] mb-4">
            Ações Rápidas
          </h2>
          <div className="space-y-3">
            {[
              { icon: UserPlus, label: 'Novo Aluno', color: 'text-[var(--gold)]' },
              { icon: Dumbbell, label: 'Criar Treino', color: 'text-[var(--gold)]' },
              { icon: Calendar, label: 'Agendar Sessão', color: 'text-[var(--gold)]' },
              { icon: TrendingUp, label: 'Nova Avaliação', color: 'text-[var(--gold)]' },
            ].map((action, i) => (
              <button
                key={i}
                className="flex items-center gap-3 w-full p-3 bg-[var(--gray-dark)]/50 rounded-lg hover:bg-[var(--gold)]/10 hover:border-[var(--gold)]/20 border border-transparent transition-all text-left"
              >
                <action.icon className={`w-4 h-4 ${action.color}`} />
                <span className="text-sm">{action.label}</span>
              </button>
            ))}
          </div>
        </Card>

        {/* Alertas */}
        <Card className="lg:col-span-3">
          <div className="flex items-center gap-2 mb-4">
            <AlertCircle className="w-4 h-4 text-[var(--warning)]" />
            <h2 className="text-lg font-semibold font-[family-name:var(--font-heading)]">
              Atenção
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-[var(--danger)]/10 border border-[var(--danger)]/20 rounded-lg">
              <p className="text-sm font-medium text-[var(--danger)]">3 pagamentos em atraso</p>
              <p className="text-xs text-[var(--gray-text)] mt-1">R$ 1.200 pendentes</p>
            </div>
            <div className="p-4 bg-[var(--warning)]/10 border border-[var(--warning)]/20 rounded-lg">
              <p className="text-sm font-medium text-[var(--warning)]">5 avaliações vencendo</p>
              <p className="text-xs text-[var(--gray-text)] mt-1">Próximos 7 dias</p>
            </div>
            <div className="p-4 bg-[var(--success)]/10 border border-[var(--success)]/20 rounded-lg">
              <p className="text-sm font-medium text-[var(--success)]">2 leads novos</p>
              <p className="text-xs text-[var(--gray-text)] mt-1">Aguardando contato</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
