import { Settings, ImagePlus } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { FotosDoSite } from '@/components/admin/fotos-do-site'
import { BackupDados } from '@/components/admin/backup-dados'
import { ContactForm, FeaturesForm, MentoriaForm, ThemeForm, VideoTelaForm, NotificacoesForm } from '@/components/admin/config-forms'

export default function ConfiguracoesPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3"><Settings className="w-6 h-6 text-[var(--gold)]" /> Configurações</h1>
        <p className="text-sm text-[var(--gray-text)] mt-1">Tudo o que você altera aqui é salvo e passa a valer no site e no sistema</p>
      </div>
      <div className="space-y-6">
        <Card>
          <h2 className="text-lg font-semibold mb-2 flex items-center gap-2"><ImagePlus className="w-5 h-5 text-[var(--gold)]" /> Fotos do Site</h2>
          <FotosDoSite />
        </Card>
        <NotificacoesForm />
        <VideoTelaForm />
        <ContactForm />
        <ThemeForm />
        <FeaturesForm />
        <MentoriaForm />
        <BackupDados />
      </div>
    </div>
  )
}
