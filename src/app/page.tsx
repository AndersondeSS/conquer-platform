import Image from 'next/image'
import Link from 'next/link'
import { Dumbbell, ClipboardCheck, TrendingUp, Calendar, Shield, Smartphone, ChevronRight, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getSitePhotos } from '@/lib/get-site-photos'
import { getSiteSettings } from '@/lib/get-site-settings'
import { BackgroundVideo } from '@/components/shared/background-video'
import { waLink, igUrl, handle, focusStyle, defaultFocus } from '@/lib/site-config'
import { PHOTO_SLOTS } from '@/lib/site-photos'

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

const features = [
  {
    icon: Dumbbell,
    title: 'Treinos Personalizados',
    description: 'Programas individuais com splits A/B/C/D/E, controle de cargas e progressão semanal.',
  },
  {
    icon: ClipboardCheck,
    title: 'Avaliação Física Completa',
    description: 'Bioimpedância, dobras cutâneas, medidas corporais e análise de composição.',
  },
  {
    icon: TrendingUp,
    title: 'Acompanhamento de Evolução',
    description: 'Gráficos, comparativos e indicadores de progresso em tempo real.',
  },
  {
    icon: Calendar,
    title: 'Agenda Inteligente',
    description: 'Horários organizados, confirmação de sessão e lembretes automáticos.',
  },
  {
    icon: Shield,
    title: 'Portal do Aluno',
    description: 'Acesso exclusivo ao treino do dia, histórico de avaliações e evolução.',
  },
  {
    icon: Smartphone,
    title: 'Acesso Mobile',
    description: 'Plataforma 100% responsiva, acesse de qualquer dispositivo, em qualquer lugar.',
  },
]

export default async function HomePage() {
  const photos = await getSitePhotos()
  const { contact, features: flags, focus, heroVideo } = await getSiteSettings()
  const WA = waLink(contact.whatsapp)
  const IG = igUrl(contact.instagram)
  const gallery = (['galeria1', 'galeria2', 'galeria3', 'galeria4'] as const).map((k) => ({
    src: photos[k],
    key: k,
    alt: PHOTO_SLOTS.find((s) => s.key === k)!.alt,
  }))

  return (
    <div className="min-h-screen bg-[var(--black)]">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 bg-[var(--black)]/90 backdrop-blur-lg border-b border-[var(--gray-dark)]/50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold font-[family-name:var(--font-heading)] tracking-[0.3em]">
            <span className="text-[var(--gold)]">CON</span>QUER
          </h1>
          <div className="flex items-center gap-4">
            <a
              href={IG}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--gray-text)] hover:text-[var(--gold)] transition-colors"
            >
              <InstagramIcon className="w-5 h-5" />
            </a>
            <Link href="/login">
              <Button size="sm" className="rounded-lg">Entrar</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero: texto + foto do Jorge inteira (funciona com foto vertical ou horizontal) */}
      <section className="relative min-h-screen flex items-center pt-24 pb-16 overflow-hidden">
        <div className="absolute inset-0">
          <Image src={photos.hero} alt="" fill sizes="100vw" className="object-cover object-top blur-3xl scale-125 opacity-25" aria-hidden />
          <BackgroundVideo v={heroVideo.site} />
          <div className="absolute inset-0 bg-gradient-to-b from-[var(--black)]/70 via-[var(--black)]/60 to-[var(--black)]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="order-2 lg:order-1">
            <p className="text-[var(--gold)] text-sm uppercase tracking-[0.4em] mb-4 font-semibold">
              Personal Trainer Jorge Hudson
            </p>
            <h2 className="text-4xl md:text-6xl lg:text-7xl font-bold font-[family-name:var(--font-heading)] leading-tight mb-6">
              TRANSFORME SEU
              <br />
              <span className="text-[var(--gold)]">CORPO</span> E SUA{' '}
              <span className="text-[var(--gold)]">MENTE</span>
            </h2>
            <p className="text-lg text-gray-300 max-w-xl mb-10 leading-relaxed">
              Treinos personalizados, acompanhamento profissional e tecnologia de ponta
              para você conquistar seus objetivos. Manaus, Amazonas.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <a href={WA} target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="rounded-lg gap-2 w-full sm:w-auto">
                  <MessageCircle className="w-5 h-5" />
                  Agende sua Avaliação
                </Button>
              </a>
              <Link href="/login">
                <Button variant="secondary" size="lg" className="rounded-lg gap-2 w-full sm:w-auto">
                  Acessar Plataforma
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="order-1 lg:order-2 flex justify-center lg:justify-end">
            <div className="relative w-full max-w-md aspect-[3/4] rounded-2xl overflow-hidden border-2 border-[var(--gold)]/40 shadow-[0_0_80px_rgba(198,164,92,0.15)]">
              <Image
                src={photos.hero}
                alt="Jorge Hudson — Personal Trainer CONQUER"
                fill
                sizes="(min-width: 1024px) 448px, 90vw"
                className="object-cover"
                style={focusStyle(focus.hero ?? defaultFocus('hero'))}
                priority
              />
              <div className="absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[var(--black)]/70 to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* Sobre Jorge */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div className="relative aspect-square max-w-md mx-auto lg:mx-0 rounded-2xl overflow-hidden border-2 border-[var(--gold)]/20">
            <Image
              src={photos.perfil}
              alt="Jorge Hudson — Personal Trainer"
              fill
              className="object-cover"
              style={focusStyle(focus.perfil ?? defaultFocus('perfil'))}
            />
          </div>
          <div>
            <p className="text-[var(--gold)] text-sm uppercase tracking-[0.3em] mb-3">Sobre</p>
            <h3 className="text-3xl md:text-4xl font-bold font-[family-name:var(--font-heading)] mb-6">
              Jorge Hudson <span className="text-[var(--gold)]">Lira dos Santos</span>
            </h3>
            <div className="space-y-4 text-[var(--gray-text)] leading-relaxed">
              <p>
                Personal Trainer certificado em Manaus, Amazonas, com vasta experiência em
                musculação, hipertrofia e transformação corporal. Fundador da metodologia CONQUER.
              </p>
              <p>
                Com uma abordagem personalizada e baseada em evidências, Jorge já ajudou centenas
                de alunos a alcançarem seus objetivos — desde iniciantes até atletas de competição.
              </p>
              <p>
                Especialista em programação de treinos com periodização, avaliação física completa
                com bioimpedância e acompanhamento nutricional integrado.
              </p>
            </div>
            <div className="mt-8 flex flex-wrap gap-4">
              <a href={WA} target="_blank" rel="noopener noreferrer">
                <Button className="rounded-lg gap-2">
                  <MessageCircle className="w-4 h-4" />
                  Fale Comigo
                </Button>
              </a>
              <a
                href={IG}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="secondary" className="rounded-lg gap-2">
                  <InstagramIcon className="w-4 h-4" />
                  @{handle(contact.instagram)}
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>

      {flags.gallery && (<>
      {/* Galeria */}
      <section className="py-24 px-6 bg-[var(--graphite)]/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-[var(--gold)] text-sm uppercase tracking-[0.3em] mb-3">Galeria</p>
            <h3 className="text-3xl md:text-4xl font-bold font-[family-name:var(--font-heading)]">
              Treino, Disciplina e <span className="text-[var(--gold)]">Resultados</span>
            </h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {gallery.map((img, i) => (
              <div
                key={i}
                className="relative aspect-[3/4] rounded-xl overflow-hidden border border-[var(--gray-dark)] hover:border-[var(--gold)]/40 transition-all duration-300 group"
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  className="object-cover"
                  style={focusStyle(focus[img.key] ?? defaultFocus(img.key))}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </div>
            ))}
          </div>
        </div>
      </section>
      </>)}

      {/* Features */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-[var(--gold)] text-sm uppercase tracking-[0.3em] mb-3">Funcionalidades</p>
            <h3 className="text-3xl md:text-4xl font-bold font-[family-name:var(--font-heading)]">
              Tudo que Você Precisa em Um Só Lugar
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div
                key={i}
                className="bg-[var(--graphite)] rounded-xl border border-[var(--gray-dark)] p-8 hover:border-[var(--gold)]/30 hover:shadow-[0_0_30px_rgba(198,164,92,0.05)] transition-all duration-300 group"
              >
                <div className="p-3 bg-[var(--gold)]/10 rounded-lg w-fit mb-5 group-hover:bg-[var(--gold)]/20 transition-colors">
                  <f.icon className="w-6 h-6 text-[var(--gold)]" />
                </div>
                <h4 className="text-lg font-semibold font-[family-name:var(--font-heading)] mb-3">{f.title}</h4>
                <p className="text-sm text-[var(--gray-text)] leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto text-center bg-gradient-to-br from-[var(--graphite)] to-[var(--gray-dark)] rounded-2xl border border-[var(--gold)]/20 p-12">
          <h3 className="text-3xl font-bold font-[family-name:var(--font-heading)] mb-4">
            Pronto para <span className="text-[var(--gold)]">Conquistar</span>?
          </h3>
          <p className="text-[var(--gray-text)] mb-8 max-w-lg mx-auto">
            Agende uma avaliação gratuita e descubra como a metodologia CONQUER pode
            transformar seus resultados.
          </p>
          <a href={WA} target="_blank" rel="noopener noreferrer">
            <Button size="lg" className="rounded-lg gap-2">
              <MessageCircle className="w-5 h-5" />
              Falar com Jorge Hudson
            </Button>
          </a>
        </div>
      </section>

      {flags.whatsapp_float && (
        <a href={WA} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-lg hover:scale-105 transition-transform">
          <MessageCircle className="w-7 h-7" />
        </a>
      )}

      {/* Footer */}
      <footer className="border-t border-[var(--gray-dark)] py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <h4 className="text-lg font-bold font-[family-name:var(--font-heading)] tracking-[0.2em] mb-1">
              <span className="text-[var(--gold)]">CON</span>QUER
            </h4>
            <p className="text-sm text-[var(--gray-text)]">
              © 2026 Personal Trainer Jorge Hudson Lira dos Santos. Manaus, AM.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <a
              href={IG}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--gray-text)] hover:text-[var(--gold)] transition-colors"
            >
              <InstagramIcon className="w-5 h-5" />
            </a>
            <a
              href={WA}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--gray-text)] hover:text-[var(--gold)] transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
