import { Bell } from 'lucide-react'
import { NotificacoesForm } from '@/components/admin/config-forms'

export default function AvisosAdminPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3"><Bell className="w-6 h-6 text-[var(--gold)]" /> Avisos</h1>
        <p className="text-sm text-[var(--gray-text)] mt-1">Envie uma mensagem para todos os alunos ou só para os que você escolher</p>
      </div>
      <NotificacoesForm />
    </div>
  )
}
