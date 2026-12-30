import { Dumbbell, Check, Calendar, TrendingUp, User, Flame } from 'lucide-react'

/** Ilustração do app do aluno dentro de um celular genérico (desenhada com HTML/CSS, sem imagem de terceiros). */
export function PhoneMockup() {
  const itens = [
    { n: 'Supino reto', d: '4 × 10', ok: true },
    { n: 'Crucifixo inclinado', d: '3 × 12', ok: true },
    { n: 'Tríceps na polia', d: '3 × 12', ok: true },
    { n: 'Desenvolvimento', d: '4 × 10', ok: false },
    { n: 'Elevação lateral', d: '3 × 15', ok: false },
  ]
  return (
    <div className="relative mx-auto w-[270px] sm:w-[300px]" role="img" aria-label="Ilustração da tela do aplicativo CONQUER FIT em um celular">
      <div className="absolute -inset-10 rounded-full blur-3xl opacity-60" style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--gold) 45%, transparent), transparent 70%)' }} aria-hidden />
      <div className="relative rounded-[2.6rem] bg-[#0b0b0b] p-[10px] shadow-[0_30px_80px_rgba(0,0,0,0.6)] ring-1 ring-white/15">
        <div className="relative rounded-[2.1rem] overflow-hidden bg-[var(--black)] aspect-[9/19] flex flex-col">
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-20 h-5 rounded-full bg-black z-10" aria-hidden />
          <div className="pt-9 px-4 pb-3 flex items-center justify-between">
            <span className="text-[13px] font-black tracking-tight font-[family-name:var(--font-heading)]">CONQUER <span className="text-[var(--gold)]">FIT</span></span>
            <span className="w-7 h-7 rounded-full bg-[var(--graphite)] border border-[var(--gray-dark)] flex items-center justify-center"><User className="w-3.5 h-3.5 text-[var(--gray-text)]" /></span>
          </div>
          <div className="px-4">
            <p className="text-[10px] uppercase tracking-widest text-[var(--gray-text)]">Treino de hoje</p>
            <p className="text-lg font-black leading-tight font-[family-name:var(--font-heading)]">Treino A</p>
            <p className="text-[11px] text-[var(--gray-text)]">Peito, ombros e tríceps</p>
          </div>
          <div className="mx-4 mt-3 rounded-2xl bg-[var(--gold)] text-black p-3 flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-black/15 flex items-center justify-center"><Flame className="w-4 h-4" /></span>
            <div className="flex-1">
              <p className="text-[11px] font-bold">3 de 5 exercícios</p>
              <div className="mt-1 h-1.5 rounded-full bg-black/20 overflow-hidden"><div className="h-full w-3/5 bg-black rounded-full" /></div>
            </div>
          </div>
          <ul className="px-4 mt-3 space-y-1.5 flex-1">
            {itens.map((i) => (
              <li key={i.n} className="flex items-center gap-2.5 rounded-xl bg-[var(--graphite)] border border-[var(--gray-dark)] px-3 py-2">
                <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${i.ok ? 'bg-[var(--gold)] text-black' : 'border border-[var(--gray-text)]'}`}>{i.ok && <Check className="w-3 h-3" />}</span>
                <span className="flex-1 text-[11px] font-semibold truncate">{i.n}</span>
                <span className="text-[10px] text-[var(--gray-text)]">{i.d}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2 grid grid-cols-4 border-t border-[var(--gray-dark)] bg-[var(--graphite)] py-2.5 text-[9px] text-[var(--gray-text)]">
            {[[Dumbbell, 'Treino', true], [TrendingUp, 'Evolução', false], [Calendar, 'Agenda', false], [User, 'Perfil', false]].map(([Ic, l, on]) => {
              const Icon = Ic as typeof Dumbbell
              return <span key={l as string} className={`flex flex-col items-center gap-0.5 ${on ? 'text-[var(--gold)]' : ''}`}><Icon className="w-4 h-4" />{l as string}</span>
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
