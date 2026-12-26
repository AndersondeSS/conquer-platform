import { Settings } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default function ConfiguracoesPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
          <Settings className="w-6 h-6 text-[var(--gold)]" />
          Configurações
        </h1>
        <p className="text-sm text-[var(--gray-text)] mt-1">Configurações da plataforma</p>
      </div>

      <div className="space-y-6">
        <Card>
          <h2 className="text-lg font-semibold mb-4">Organização</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1">Nome da Organização</label>
              <input type="text" defaultValue="CONQUER — Personal Training" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm" />
            </div>
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1">Fuso Horário</label>
              <input type="text" defaultValue="America/Manaus (UTC-4)" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm" readOnly />
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold mb-4">WhatsApp</h2>
          <div>
            <label className="block text-sm text-[var(--gray-text)] mb-1">Número</label>
            <input type="text" defaultValue="+55 92 98458-7740" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm" />
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold mb-4">Redes Sociais</h2>
          <div>
            <label className="block text-sm text-[var(--gray-text)] mb-1">Instagram</label>
            <input type="text" defaultValue="@j0rgehudson" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm" />
          </div>
        </Card>

        <div className="flex justify-end">
          <Button>Salvar Configurações</Button>
        </div>
      </div>
    </div>
  )
}
