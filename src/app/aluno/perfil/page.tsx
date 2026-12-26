import { User } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function AlunoPerfilPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
          <User className="w-6 h-6 text-[var(--gold)]" />
          Meu Perfil
        </h1>
      </div>

      <div className="max-w-2xl space-y-6">
        <Card>
          <div className="flex items-center gap-4 mb-6">
            <div className="w-20 h-20 rounded-full bg-[var(--gold)]/20 flex items-center justify-center text-[var(--gold)] font-bold text-2xl">CS</div>
            <div>
              <h2 className="text-lg font-bold">Carlos Silva</h2>
              <p className="text-sm text-[var(--gold)]">Aluno Premium</p>
              <p className="text-xs text-[var(--gray-text)]">Desde Outubro 2026</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[var(--gray-text)] mb-1">Email</label>
              <input type="email" defaultValue="carlos@email.com" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[var(--gray-text)] mb-1">Telefone</label>
              <input type="tel" defaultValue="(92) 99999-1234" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[var(--gray-text)] mb-1">Data de Nascimento</label>
              <input type="text" defaultValue="15/03/1995" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-[var(--gray-text)] mb-1">Objetivo</label>
              <input type="text" defaultValue="Hipertrofia" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm" />
            </div>
          </div>
        </Card>

        <div className="flex justify-end">
          <Button>Salvar Alterações</Button>
        </div>
      </div>
    </div>
  )
}
