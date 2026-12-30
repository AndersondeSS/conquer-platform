import Link from 'next/link'
import { Dumbbell, ClipboardCheck, TrendingUp, Calendar, PlayCircle, Smartphone, ArrowRight, MessageCircle, Check, ScanLine, Flame } from 'lucide-react'
import { getSitePhotos } from '@/lib/get-site-photos'
import { getSiteSettings } from '@/lib/get-site-settings'
import { BackgroundVideo } from '@/components/shared/background-video'
import { Logo } from '@/components/shared/logo'
import { waLink, waDigits, igUrl, handle, defaultFocus, mediaOpt } from '@/lib/site-config'
import { SITE_URL } from '@/lib/site-url'
import { SlotMedia } from '@/components/shared/slot-media'
import { PHOTO_SLOTS } from '@/lib/site-photos'
import { getReviews } from '@/lib/get-reviews'
import { PhoneMockup } from '@/components/site/phone-mockup'
import { Stars } from '@/components/site/stars'
import { AvaliacaoForm } from '@/components/site/avaliacao-form'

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
  { icon: Dumbbell, title: 'Treinos sob medida', description: 'Fichas A/B/C/D/E com séries, cargas e descanso, montadas para o seu objetivo e ajustadas a cada semana.' },
  { icon: PlayCircle, title: 'Vídeo de cada exercício', description: 'Veja como executar cada movimento direto no treino, com instruções passo a passo do seu personal.' },
  { icon: ScanLine, title: 'Avaliação InBody automática', description: 'Envie o laudo em foto ou PDF e o sistema lê, lança todos os dados e compara com as avaliações anteriores.' },
  { icon: TrendingUp, title: 'Evolução em gráficos', description: 'Peso, gordura, massa muscular e medidas em gráficos claros, para ver o resultado acontecendo.' },
  { icon: Calendar, title: 'Agenda e frequência', description: 'Horários organizados, sessões confirmadas e a sua semana de treinos marcada dia a dia.' },
  { icon: Smartphone, title: 'Tudo no celular', description: 'Portal do aluno com treino do dia, fotos de progresso, arquivos e faturas, em qualquer lugar.' },
]

const steps = [
  { n: '01', title: 'Avaliação completa', text: 'Bioimpedância InBody, medidas e fotos para saber exatamente de onde você parte.' },
  { n: '02', title: 'Treino feito para você', text: 'Programação individual com vídeos de execução e carga registrada a cada treino.' },
  { n: '03', title: 'Evolução comprovada', text: 'Reavaliações comparadas lado a lado, com gráficos e feedback direto do Jorge.' },
]

const marquee = ['Treinos personalizados', 'Avaliação InBody', 'Evolução em gráficos', 'Vídeos de exercícios', 'Agenda', 'Portal do aluno', 'Resultados reais']

export default async function HomePage() {
  const photos = await getSitePhotos()
  const reviews = await getReviews()
  const { contact, features: flags, focus, heroVideo, mediaOpts } = await getSiteSettings()
  const WA = waLink(contact.whatsapp)
  const IG = igUrl(contact.instagram)
  const opt = (k: string) => mediaOpt(mediaOpts, k)
  const alt = (k: string) => PHOTO_SLOTS.find((s) => s.key === k)!.alt
  const fx = (k: string) => focus[k] ?? defaultFocus(k)
  // colagem do topo: só entram as mídias ativadas, e o layout se ajusta à quantidade
  const collage = (['hero', 'galeria1', 'perfil'] as const).filter((k) => opt(k).enabled)
  const gallery = (['galeria1', 'galeria2', 'galeria3', 'galeria4'] as const).filter((k) => opt(k).enabled)
  const showAbout = opt('perfil').enabled
  const showGallery = flags.gallery && gallery.length > 0
  const centered = collage.length === 0

  const pill = 'inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 text-sm font-bold uppercase tracking-wide transition-all hover:-translate-y-0.5'

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    name: 'CONQUER FIT — Personal Trainer Jorge Hudson',
    description: 'Personal trainer em Manaus: treino personalizado, avaliação InBody e acompanhamento da evolução.',
    url: SITE_URL,
    telephone: waDigits(contact.whatsapp) ? `+${waDigits(contact.whatsapp)}` : undefined,
    areaServed: { '@type': 'City', name: 'Manaus' },
    address: { '@type': 'PostalAddress', addressLocality: 'Manaus', addressRegion: 'AM', addressCountry: 'BR' },
    founder: { '@type': 'Person', name: 'Jorge Hudson dos Santos', jobTitle: 'Personal Trainer' },
    sameAs: [IG],
  }

  return (
    <div className="min-h-screen bg-[var(--black)] text-[var(--white)] overflow-x-hidden">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 backdrop-blur-xl bg-[var(--black)]/80 border-b border-[var(--gray-dark)]/60">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" aria-label="CONQUER FIT"><Logo className="text-xl" /></Link>
          <div className="hidden md:flex items-center gap-8 text-xs font-bold uppercase tracking-wider text-[var(--gray-text)]">
            <a href="#funcionalidades" className="hover:text-[var(--white)] transition-colors">Funcionalidades</a>
            <a href="#como-funciona" className="hover:text-[var(--white)] transition-colors">Como funciona</a>
            <a href="#sobre" className="hover:text-[var(--white)] transition-colors">Sobre</a>
            {showGallery && <a href="#resultados" className="hover:text-[var(--white)] transition-colors">Resultados</a>}
            <a href="#depoimentos" className="hover:text-[var(--white)] transition-colors">Depoimentos</a>
          </div>
          <div className="flex items-center gap-3">
            <a href={IG} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="hidden sm:block text-[var(--gray-text)] hover:text-[var(--gold)] transition-colors"><InstagramIcon className="w-5 h-5" /></a>
            <Link href="/login" className="rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wide border border-[var(--gray-dark)] hover:border-[var(--gold)] transition-colors">Entrar</Link>
            <a href={WA} target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-wide bg-[var(--gold)] text-black hover:brightness-105 transition">Agendar</a>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-28 overflow-hidden">
        <div className="absolute inset-0" aria-hidden>
          <div className="absolute inset-0" style={{ background: 'radial-gradient(900px 520px at 78% 8%, color-mix(in srgb, var(--gold) 30%, transparent), transparent 70%), radial-gradient(700px 420px at 0% 100%, color-mix(in srgb, var(--gold) 14%, transparent), transparent 70%)' }} />
          <BackgroundVideo v={heroVideo.site} />
        </div>

        <div className={`relative z-10 max-w-7xl mx-auto px-6 grid gap-14 items-center ${centered ? '' : 'lg:grid-cols-[1.05fr_0.95fr]'}`}>
          <div className={centered ? 'max-w-3xl mx-auto text-center flex flex-col items-center' : ''}>
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--gold)]/50 bg-[var(--gold)]/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--gold)] mb-6">
              <Flame className="w-3.5 h-3.5" /> Personal Trainer Jorge Hudson
            </span>
            <h1 className="text-[2.6rem] sm:text-6xl xl:text-7xl font-black uppercase leading-[0.98] tracking-tight font-[family-name:var(--font-heading)] mb-6">
              Treine, meça e <span className="text-[var(--gold)]">evolua</span> com quem entende do assunto
            </h1>
            <p className={`text-lg max-w-xl mb-9 leading-relaxed text-[var(--gray-text)] ${centered ? 'mx-auto' : ''}`}>
              A plataforma CONQUER FIT reúne treino personalizado, avaliação InBody e acompanhamento da sua evolução em um só lugar. Manaus, Amazonas.
            </p>
            <div className={`flex flex-col sm:flex-row gap-3 ${centered ? 'justify-center' : ''}`}>
              <a href={WA} target="_blank" rel="noopener noreferrer" className={`${pill} bg-[var(--gold)] text-black shadow-[0_10px_30px_color-mix(in_srgb,var(--gold)_35%,transparent)]`}>
                <MessageCircle className="w-5 h-5" /> Agende sua avaliação
              </a>
              <Link href="/login" className={`${pill} border-2 border-[var(--white)]/80 hover:bg-[var(--white)] hover:text-[var(--black)]`}>
                Acessar plataforma <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className={`mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[var(--gray-text)] ${centered ? 'justify-center' : ''}`}>
              {['Treino com vídeo', 'Laudo InBody lido automaticamente', 'Evolução em gráficos'].map((t) => (
                <span key={t} className="inline-flex items-center gap-2"><Check className="w-4 h-4 text-[var(--gold)]" />{t}</span>
              ))}
            </div>
          </div>

          {/* Colagem de fotos/vídeos (estilo everfit). Some sozinha se tudo estiver desativado. */}
          {collage.length > 0 && (
            <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
              {collage.length === 3 && (
                <div className="grid grid-cols-[1fr_0.62fr] gap-4 items-start">
                  <div className="relative aspect-[3/4] rounded-[2rem] overflow-hidden shadow-2xl ring-1 ring-black/10 bg-[var(--graphite)]">
                    <SlotMedia src={photos[collage[0]]} alt={alt(collage[0])} opt={opt(collage[0])} focus={fx(collage[0])} sound sizes="(min-width: 1024px) 30vw, 60vw" priority />
                  </div>
                  <div className="space-y-4 pt-10">
                    {collage.slice(1).map((k) => (
                      <div key={k} className="relative aspect-square rounded-[1.5rem] overflow-hidden shadow-xl ring-1 ring-black/10 bg-[var(--graphite)]">
                        <SlotMedia src={photos[k]} alt={alt(k)} opt={opt(k)} focus={fx(k)} sizes="(min-width: 1024px) 18vw, 35vw" />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {collage.length === 2 && (
                <div className="grid grid-cols-2 gap-4 items-start">
                  {collage.map((k, i) => (
                    <div key={k} className={`relative aspect-[3/4] overflow-hidden shadow-2xl ring-1 ring-black/10 bg-[var(--graphite)] ${i === 0 ? 'rounded-[2rem]' : 'rounded-[1.75rem] mt-10'}`}>
                      <SlotMedia src={photos[k]} alt={alt(k)} opt={opt(k)} focus={fx(k)} sizes="(min-width: 1024px) 24vw, 45vw" priority={i === 0} sound={i === 0} />
                    </div>
                  ))}
                </div>
              )}
              {collage.length === 1 && (
                <div className="relative mx-auto max-w-sm aspect-[3/4] rounded-[2rem] overflow-hidden shadow-2xl ring-1 ring-black/10 bg-[var(--graphite)]">
                  <SlotMedia src={photos[collage[0]]} alt={alt(collage[0])} opt={opt(collage[0])} focus={fx(collage[0])} sound sizes="(min-width: 1024px) 30vw, 80vw" priority />
                </div>
              )}
              {flags.floating_badges && (
                <>
                  <div className="absolute -left-3 sm:-left-8 bottom-10 rounded-2xl bg-[var(--graphite)] border border-[var(--gray-dark)] shadow-2xl px-4 py-3 flex items-center gap-3 animate-[floaty_6s_ease-in-out_infinite]">
                    <span className="w-10 h-10 rounded-full bg-[var(--gold)] text-black flex items-center justify-center"><Check className="w-5 h-5" /></span>
                    <div><p className="text-sm font-bold leading-tight">Treino concluído</p><p className="text-xs text-[var(--gray-text)]">Feedback enviado ao personal</p></div>
                  </div>
                  <div className="absolute -right-2 sm:-right-6 top-6 rounded-2xl bg-[var(--graphite)] border border-[var(--gray-dark)] shadow-2xl px-4 py-3 flex items-center gap-3 animate-[floaty_7s_ease-in-out_infinite_1s]">
                    <span className="w-10 h-10 rounded-full bg-[var(--gold)]/20 text-[var(--gold)] flex items-center justify-center"><TrendingUp className="w-5 h-5" /></span>
                    <div><p className="text-sm font-bold leading-tight">Evolução</p><p className="text-xs text-[var(--gray-text)]">Comparativo InBody</p></div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Faixa em movimento */}
      <div className="border-y border-[var(--gray-dark)] bg-[var(--gold)] text-black overflow-hidden py-4" aria-hidden>
        <div className="flex w-max animate-[marquee_32s_linear_infinite] whitespace-nowrap">
          {[0, 1].map((r) => (
            <div key={r} className="flex items-center">
              {marquee.map((m) => (<span key={m + r} className="mx-6 text-lg sm:text-2xl font-black uppercase tracking-tight font-[family-name:var(--font-heading)] flex items-center gap-12">{m}<span className="text-base">✦</span></span>))}
            </div>
          ))}
        </div>
      </div>

      {/* O app no celular */}
      <section className="py-24 px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <p className="text-[var(--gold)] text-sm font-bold uppercase tracking-[0.3em] mb-3">O app do aluno</p>
            <h2 className="text-4xl md:text-6xl font-black uppercase leading-[1] tracking-tight font-[family-name:var(--font-heading)] mb-6">Seu treino <span className="text-[var(--gold)]">no bolso</span></h2>
            <p className="text-lg text-[var(--gray-text)] leading-relaxed mb-8 max-w-xl">Abra o app, veja o treino do dia, marque cada exercício e acompanhe a sua evolução. Funciona direto no navegador do celular, e dá para instalar na tela inicial.</p>
            <ul className="space-y-3 mb-9">{['Treino do dia com vídeo de cada exercício', 'Avisos do Jorge direto no celular', 'Fotos, avaliações e gráficos de evolução'].map((t) => <li key={t} className="flex items-start gap-3"><span className="mt-0.5 w-5 h-5 rounded-full bg-[var(--gold)] text-black flex items-center justify-center shrink-0"><Check className="w-3 h-3" /></span>{t}</li>)}</ul>
            <Link href="/instalar" className={`${pill} border-2 border-[var(--white)]/80 hover:bg-[var(--white)] hover:text-[var(--black)]`}>Como instalar o app <ArrowRight className="w-4 h-4" /></Link>
          </div>
          <PhoneMockup />
        </div>
      </section>

      {/* Tudo em um só lugar */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl md:text-6xl font-black uppercase leading-[1] tracking-tight font-[family-name:var(--font-heading)] max-w-4xl mb-14">
            Todo o seu acompanhamento <span className="text-[var(--gold)]">em um só lugar</span>
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-[2rem] bg-[var(--graphite)] border border-[var(--gray-dark)] p-8 lg:p-10">
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--gold)]">Para o aluno</span>
              <h3 className="text-2xl lg:text-3xl font-black uppercase mt-2 mb-2 font-[family-name:var(--font-heading)]">Seu treino, na palma da mão</h3>
              <p className="text-[var(--gray-text)] mb-6">Um app simples para treinar e acompanhar o próprio progresso.</p>
              <ul className="space-y-3">{['Treino do dia com vídeo de cada exercício', 'Registro de cargas e feedback do treino', 'Fotos de progresso e arquivos do personal', 'Avaliações e gráficos de evolução'].map((t) => <li key={t} className="flex items-start gap-3"><span className="mt-0.5 w-5 h-5 rounded-full bg-[var(--gold)] text-black flex items-center justify-center shrink-0"><Check className="w-3 h-3" /></span>{t}</li>)}</ul>
            </div>
            <div className="rounded-[2rem] bg-[var(--gold)] text-black p-8 lg:p-10">
              <span className="text-xs font-bold uppercase tracking-[0.2em] opacity-70">Para o personal</span>
              <h3 className="text-2xl lg:text-3xl font-black uppercase mt-2 mb-2 font-[family-name:var(--font-heading)]">Gestão sem planilha</h3>
              <p className="opacity-80 mb-6">Alunos, treinos, avaliações, agenda e financeiro no mesmo painel.</p>
              <ul className="space-y-3">{['Cadastro de alunos e acessos em poucos cliques', 'Biblioteca de exercícios com vídeos', 'Laudo InBody lido e lançado automaticamente', 'Agenda, cobranças e acompanhamento dos treinos'].map((t) => <li key={t} className="flex items-start gap-3"><span className="mt-0.5 w-5 h-5 rounded-full bg-black text-[var(--gold)] flex items-center justify-center shrink-0"><Check className="w-3 h-3" /></span>{t}</li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      {/* Funcionalidades */}
      <section id="funcionalidades" className="py-24 px-6 bg-[var(--graphite)]/40">
        <div className="max-w-7xl mx-auto">
          <p className="text-[var(--gold)] text-sm font-bold uppercase tracking-[0.3em] mb-3">Funcionalidades</p>
          <h2 className="text-4xl md:text-5xl font-black uppercase leading-[1] tracking-tight font-[family-name:var(--font-heading)] mb-14 max-w-3xl">Tudo o que você precisa para evoluir</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f) => (
              <div key={f.title} className="group rounded-[1.75rem] bg-[var(--graphite)] border border-[var(--gray-dark)] p-8 hover:-translate-y-1 hover:border-[var(--gold)] transition-all duration-300">
                <span className="w-12 h-12 rounded-2xl bg-[var(--gold)] text-black flex items-center justify-center mb-6"><f.icon className="w-6 h-6" /></span>
                <h3 className="text-xl font-black uppercase leading-tight mb-3 font-[family-name:var(--font-heading)]">{f.title}</h3>
                <p className="text-sm text-[var(--gray-text)] leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Como funciona */}
      <section id="como-funciona" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <p className="text-[var(--gold)] text-sm font-bold uppercase tracking-[0.3em] mb-3">Como funciona</p>
          <h2 className="text-4xl md:text-5xl font-black uppercase leading-[1] tracking-tight font-[family-name:var(--font-heading)] mb-14 max-w-3xl">Três passos para conquistar seu resultado</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {steps.map((s) => (
              <div key={s.n} className="rounded-[1.75rem] border border-[var(--gray-dark)] p-8 relative overflow-hidden">
                <span className="text-8xl font-black text-[var(--gold)]/20 absolute -top-2 right-4 leading-none font-[family-name:var(--font-heading)]">{s.n}</span>
                <h3 className="relative text-2xl font-black uppercase leading-tight mb-3 mt-10 font-[family-name:var(--font-heading)]">{s.title}</h3>
                <p className="relative text-[var(--gray-text)] leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sobre */}
      <section id="sobre" className="py-24 px-6 bg-[var(--graphite)]/40">
        <div className={`${showAbout ? 'max-w-7xl lg:grid-cols-2' : 'max-w-3xl'} mx-auto grid gap-16 items-center`}>
          {showAbout && (
            <div className="relative aspect-[4/5] max-w-md mx-auto lg:mx-0 w-full rounded-[2rem] overflow-hidden shadow-2xl ring-1 ring-black/10 bg-[var(--graphite)]">
              <SlotMedia src={photos.perfil} alt={alt('perfil')} opt={opt('perfil')} focus={fx('perfil')} sizes="(min-width: 1024px) 40vw, 90vw" />
            </div>
          )}
          <div>
            <p className="text-[var(--gold)] text-sm font-bold uppercase tracking-[0.3em] mb-3">Sobre</p>
            <h2 className="text-4xl md:text-5xl font-black uppercase leading-[1] tracking-tight font-[family-name:var(--font-heading)] mb-6">
              Jorge Hudson <span className="text-[var(--gold)]">Lira dos Santos</span>
            </h2>
            <div className="space-y-4 text-[var(--gray-text)] leading-relaxed text-lg">
              <p>Personal Trainer certificado em Manaus, Amazonas, com vasta experiência em musculação, hipertrofia e transformação corporal. Fundador da metodologia CONQUER.</p>
              <p>Com uma abordagem personalizada e baseada em evidências, Jorge já ajudou centenas de alunos a alcançarem seus objetivos, desde iniciantes até atletas de competição.</p>
              <p>Especialista em programação de treinos com periodização, avaliação física completa com bioimpedância e acompanhamento nutricional integrado.</p>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={WA} target="_blank" rel="noopener noreferrer" className={`${pill} bg-[var(--gold)] text-black`}><MessageCircle className="w-4 h-4" /> Fale comigo</a>
              <a href={IG} target="_blank" rel="noopener noreferrer" className={`${pill} border-2 border-[var(--white)]/80 hover:bg-[var(--white)] hover:text-[var(--black)]`}><InstagramIcon className="w-4 h-4" /> @{handle(contact.instagram)}</a>
            </div>
          </div>
        </div>
      </section>

      {showGallery && (
        <section id="resultados" className="py-24 px-6">
          <div className="max-w-7xl mx-auto">
            <p className="text-[var(--gold)] text-sm font-bold uppercase tracking-[0.3em] mb-3">Resultados</p>
            <h2 className="text-4xl md:text-5xl font-black uppercase leading-[1] tracking-tight font-[family-name:var(--font-heading)] mb-14 max-w-3xl">Treino, disciplina e <span className="text-[var(--gold)]">resultados</span></h2>
            <div className={`grid gap-4 mx-auto ${['', 'grid-cols-1 max-w-xs', 'grid-cols-2 max-w-2xl', 'grid-cols-2 md:grid-cols-3 max-w-4xl', 'grid-cols-2 md:grid-cols-4'][gallery.length]}`}>
              {gallery.map((k, i) => (
                <div key={k} className={`relative aspect-[3/4] rounded-[1.75rem] overflow-hidden ring-1 ring-black/10 bg-[var(--graphite)] ${i % 2 && gallery.length > 1 ? 'md:translate-y-8' : ''}`}>
                  <SlotMedia src={photos[k]} alt={alt(k)} opt={opt(k)} focus={fx(k)} sizes="(min-width: 768px) 25vw, 50vw" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Depoimentos */}
      <section id="depoimentos" className="py-24 px-6 bg-[var(--graphite)]/40">
        <div className="max-w-7xl mx-auto">
          <p className="text-[var(--gold)] text-sm font-bold uppercase tracking-[0.3em] mb-3">Depoimentos</p>
          <h2 className="text-4xl md:text-5xl font-black uppercase leading-[1] tracking-tight font-[family-name:var(--font-heading)] mb-6 max-w-3xl">O que dizem sobre o <span className="text-[var(--gold)]">Jorge</span></h2>
          {reviews.count > 0 && (
            <div className="flex items-center gap-4 mb-10">
              <span className="text-5xl font-black font-[family-name:var(--font-heading)]">{reviews.average.toFixed(1).replace('.', ',')}</span>
              <div><Stars value={reviews.average} className="w-5 h-5" /><p className="text-sm text-[var(--gray-text)] mt-1">{reviews.count} {reviews.count === 1 ? 'avaliação' : 'avaliações'}</p></div>
            </div>
          )}
          <div className={`grid gap-6 ${reviews.count > 0 ? 'lg:grid-cols-[1.6fr_1fr]' : 'max-w-xl'} items-start`}>
            {reviews.count > 0 && (
              <div className="grid sm:grid-cols-2 gap-5">
                {reviews.items.map((r) => (
                  <figure key={r.id} className="rounded-[1.75rem] bg-[var(--graphite)] border border-[var(--gray-dark)] p-6">
                    <Stars value={r.rating} />
                    <blockquote className="text-sm leading-relaxed text-[var(--white)]/90 mt-3 whitespace-pre-wrap break-words">{r.comment}</blockquote>
                    <figcaption className="mt-4 text-sm font-semibold flex items-center gap-2">{r.author_name}{r.source === 'aluno' && <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--gold)] text-black">Aluno</span>}</figcaption>
                  </figure>
                ))}
              </div>
            )}
            <AvaliacaoForm />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto text-center rounded-[2.5rem] bg-[var(--gold)] text-black p-10 sm:p-16 relative overflow-hidden">
          <h2 className="text-4xl md:text-6xl font-black uppercase leading-[1] tracking-tight font-[family-name:var(--font-heading)] mb-5">Pronto para conquistar?</h2>
          <p className="max-w-xl mx-auto mb-8 text-lg opacity-80">Agende uma avaliação e descubra como a metodologia CONQUER FIT pode transformar os seus resultados.</p>
          <a href={WA} target="_blank" rel="noopener noreferrer" className={`${pill} bg-black text-[var(--gold)]`}><MessageCircle className="w-5 h-5" /> Falar com Jorge Hudson</a>
        </div>
      </section>

      {flags.whatsapp_float && (
        <a href={WA} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-lg hover:scale-105 transition-transform">
          <MessageCircle className="w-7 h-7" />
        </a>
      )}

      <footer className="border-t border-[var(--gray-dark)] py-10 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div>
            <Logo className="text-lg" />
            <p className="text-sm text-[var(--gray-text)] mt-2">© 2026 Personal Trainer Jorge Hudson Lira dos Santos. Manaus, AM.</p>
          </div>
          <div className="flex items-center gap-5">
            <a href={IG} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-[var(--gray-text)] hover:text-[var(--gold)] transition-colors"><InstagramIcon className="w-5 h-5" /></a>
            <a href={WA} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="text-[var(--gray-text)] hover:text-[var(--gold)] transition-colors"><MessageCircle className="w-5 h-5" /></a>
            <Link href="/login" className="text-xs font-bold uppercase tracking-wider text-[var(--gray-text)] hover:text-[var(--gold)]">Área do aluno</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
