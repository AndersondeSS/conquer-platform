import { Users, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

const mockTeam = [
  { name: 'Jorge Hudson', role: 'Proprietário / Personal Trainer', email: 'jorge@conquer.com', status: 'active' },
  { name: 'Anderson Santos', role: 'Administrador', email: 'anderson@adesouzasantos.com', status: 'active' },
]

export default function EquipePage() {
  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
            <Users className="w-6 h-6 text-[var(--gold)]" />
            Equipe
          </h1>
          <p className="text-sm text-[var(--gray-text)] mt-1">Gestão de membros e permissões</p>
        </div>
        <Button className="rounded-lg gap-2">
          <Plus className="w-4 h-4" />
          Convidar Membro
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {mockTeam.map((m, i) => (
          <Card key={i} hover>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[var(--gold)]/20 flex items-center justify-center text-[var(--gold)] font-bold text-lg">
                {m.name.split(' ').map(n => n[0]).join('')}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">{m.name}</h3>
                <p className="text-sm text-[var(--gold)]">{m.role}</p>
                <p className="text-xs text-[var(--gray-text)]">{m.email}</p>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-[var(--success)]/20 text-[var(--success)] font-medium">Ativo</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
