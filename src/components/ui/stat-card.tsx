import { Card } from './card'
import { LucideIcon } from 'lucide-react'

interface StatCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  change?: string | { value: number; type: 'positive' | 'negative' | 'neutral' }
  changeType?: 'positive' | 'negative' | 'neutral'
}

export function StatCard({ title, value, icon: Icon, change, changeType = 'neutral' }: StatCardProps) {
  const changeColors = {
    positive: 'text-[var(--success)]',
    negative: 'text-[var(--danger)]',
    neutral: 'text-[var(--gray-text)]',
  }

  const resolvedType = typeof change === 'object' ? change.type : changeType
  const resolvedText = typeof change === 'object' ? `${change.value > 0 ? '+' : ''}${change.value}` : change

  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-[var(--gray-text)] mb-1">{title}</p>
          <p className="text-2xl font-bold font-[family-name:var(--font-heading)]">{value}</p>
          {resolvedText && (
            <p className={`text-xs mt-1 ${changeColors[resolvedType]}`}>{resolvedText}</p>
          )}
        </div>
        <div className="p-3 bg-[var(--gold)]/10 rounded-lg">
          <Icon className="w-5 h-5 text-[var(--gold)]" />
        </div>
      </div>
    </Card>
  )
}
