import { Settings, Phone, Globe, Video, ExternalLink, Link2, ImagePlus } from 'lucide-react'

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  )
}
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { FotosDoSite } from '@/components/admin/fotos-do-site'

export default function ConfiguracoesPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
          <Settings className="w-6 h-6 text-[var(--gold)]" />
          Configurações
        </h1>
        <p className="text-sm text-[var(--gray-text)] mt-1">Configurações gerais da plataforma CONQUER</p>
      </div>

      <div className="space-y-6">
        {/* Fotos do Site */}
        <Card>
          <h2 className="text-lg font-semibold mb-2 flex items-center gap-2">
            <ImagePlus className="w-5 h-5 text-[var(--gold)]" />
            Fotos do Site
          </h2>
          <FotosDoSite />
        </Card>

        {/* Organização */}
        <Card>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Globe className="w-5 h-5 text-[var(--gold)]" />
            Organização
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1">Nome da Organização</label>
              <input type="text" defaultValue="CONQUER — Personal Training" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm focus:border-[var(--gold)] focus:outline-none transition" />
            </div>
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1">Fuso Horário</label>
              <input type="text" defaultValue="America/Manaus (UTC-4)" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm" readOnly />
            </div>
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1">E-mail de Contato</label>
              <input type="email" defaultValue="contato@conquer.fit" placeholder="email@exemplo.com" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm focus:border-[var(--gold)] focus:outline-none transition" />
            </div>
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1">Endereço / Local de Atendimento</label>
              <input type="text" defaultValue="Manaus - AM" placeholder="Cidade, bairro ou academia" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm focus:border-[var(--gold)] focus:outline-none transition" />
            </div>
          </div>
        </Card>

        {/* Redes Sociais e Contato */}
        <Card>
          <h2 className="text-lg font-semibold mb-2 flex items-center gap-2">
            <Link2 className="w-5 h-5 text-[var(--gold)]" />
            Redes Sociais e Contato
          </h2>
          <p className="text-xs text-[var(--gray-text)] mb-4">
            Estes links aparecem no site institucional, no rodapé do sistema e no portal do aluno.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" /> WhatsApp
              </label>
              <input type="text" defaultValue="+55 92 98458-7740" placeholder="+55 92 99999-9999" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm focus:border-[var(--gold)] focus:outline-none transition" />
              <span className="text-xs text-[var(--gray-text)] mt-1 block">Link gerado: wa.me/5592984587740</span>
            </div>
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1 flex items-center gap-1.5">
                <InstagramIcon className="w-3.5 h-3.5" /> Instagram
              </label>
              <input type="text" defaultValue="@j0rgehudson" placeholder="@seuusuario" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm focus:border-[var(--gold)] focus:outline-none transition" />
              <span className="text-xs text-[var(--gray-text)] mt-1 block">Link gerado: instagram.com/j0rgehudson</span>
            </div>
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1 flex items-center gap-1.5">
                <ExternalLink className="w-3.5 h-3.5" /> YouTube (opcional)
              </label>
              <input type="text" defaultValue="" placeholder="youtube.com/@seucanal" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm focus:border-[var(--gold)] focus:outline-none transition" />
            </div>
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1 flex items-center gap-1.5">
                <ExternalLink className="w-3.5 h-3.5" /> TikTok (opcional)
              </label>
              <input type="text" defaultValue="" placeholder="tiktok.com/@seuusuario" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm focus:border-[var(--gold)] focus:outline-none transition" />
            </div>
          </div>
          <div className="mt-4 p-3 bg-[var(--graphite)] rounded-lg border border-[var(--gray-dark)]">
            <p className="text-xs text-[var(--gray-text)]">
              <strong className="text-[var(--gold)]">Dica:</strong> O botão de WhatsApp aparece automaticamente no site institucional e no portal do aluno.
              O link do Instagram aparece no rodapé e na seção &quot;Sobre&quot; do site.
            </p>
          </div>
        </Card>

        {/* Mentoria Online */}
        <Card>
          <h2 className="text-lg font-semibold mb-2 flex items-center gap-2">
            <Video className="w-5 h-5 text-[var(--gold)]" />
            Mentoria Online
          </h2>
          <p className="text-xs text-[var(--gray-text)] mb-4">
            Configure a mentoria online para atender alunos remotamente.
          </p>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-[var(--graphite)] rounded-lg border border-[var(--gray-dark)]">
              <div>
                <p className="text-sm font-medium text-white">Habilitar Mentoria Online</p>
                <p className="text-xs text-[var(--gray-text)]">Permite que alunos agendem sessões de mentoria por videochamada</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-[var(--gray-dark)] rounded-full peer peer-checked:bg-[var(--gold)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-[var(--gray-text)] mb-1">Plataforma de Videochamada</label>
                <select defaultValue="google-meet" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm focus:border-[var(--gold)] focus:outline-none transition">
                  <option value="google-meet">Google Meet</option>
                  <option value="zoom">Zoom</option>
                  <option value="whatsapp-video">WhatsApp Vídeo</option>
                  <option value="custom">Link personalizado</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-[var(--gray-text)] mb-1">Link da Sala / ID da Reunião</label>
                <input type="text" defaultValue="" placeholder="meet.google.com/xxx-xxxx-xxx" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm focus:border-[var(--gold)] focus:outline-none transition" />
              </div>
              <div>
                <label className="block text-sm text-[var(--gray-text)] mb-1">Duração Padrão da Sessão</label>
                <select defaultValue="60" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm focus:border-[var(--gold)] focus:outline-none transition">
                  <option value="30">30 minutos</option>
                  <option value="45">45 minutos</option>
                  <option value="60">60 minutos</option>
                  <option value="90">90 minutos</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-[var(--gray-text)] mb-1">Valor da Sessão Avulsa</label>
                <input type="text" defaultValue="" placeholder="R$ 150,00" className="w-full bg-[var(--graphite)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm focus:border-[var(--gold)] focus:outline-none transition" />
              </div>
            </div>

            <div className="p-3 bg-[var(--graphite)] rounded-lg border border-[var(--gray-dark)]">
              <p className="text-xs text-[var(--gray-text)]">
                <strong className="text-[var(--gold)]">Como funciona:</strong> Ao habilitar, os alunos podem solicitar sessões de mentoria online pela Agenda.
                O link da videochamada é enviado automaticamente ao confirmar o agendamento.
                Alunos de planos Premium têm sessões inclusas conforme configurado em Planos.
              </p>
            </div>
          </div>
        </Card>

        {/* Aparência do Site */}
        <Card>
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Settings className="w-5 h-5 text-[var(--gold)]" />
            Site Institucional
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-[var(--graphite)] rounded-lg border border-[var(--gray-dark)]">
              <div>
                <p className="text-sm font-medium text-white">Exibir Galeria de Fotos</p>
                <p className="text-xs text-[var(--gray-text)]">Mostra a galeria com fotos do profissional no site</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-[var(--gray-dark)] rounded-full peer peer-checked:bg-[var(--gold)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
              </label>
            </div>
            <div className="flex items-center justify-between p-3 bg-[var(--graphite)] rounded-lg border border-[var(--gray-dark)]">
              <div>
                <p className="text-sm font-medium text-white">Exibir Planos e Preços</p>
                <p className="text-xs text-[var(--gray-text)]">Mostra os cards de planos com valores no site público</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-[var(--gray-dark)] rounded-full peer peer-checked:bg-[var(--gold)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
              </label>
            </div>
            <div className="flex items-center justify-between p-3 bg-[var(--graphite)] rounded-lg border border-[var(--gray-dark)]">
              <div>
                <p className="text-sm font-medium text-white">Botão de WhatsApp Flutuante</p>
                <p className="text-xs text-[var(--gray-text)]">Exibe botão fixo no canto inferior direito do site</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" defaultChecked className="sr-only peer" />
                <div className="w-11 h-6 bg-[var(--gray-dark)] rounded-full peer peer-checked:bg-[var(--gold)] after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
              </label>
            </div>
          </div>
        </Card>

        <div className="flex justify-end gap-3">
          <Button variant="secondary">Cancelar</Button>
          <Button>Salvar Configurações</Button>
        </div>
      </div>
    </div>
  )
}
