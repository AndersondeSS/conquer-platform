'use client'

import { useEffect, useState } from 'react'
import { Dumbbell, Check, ScanLine, TrendingUp, User, Flame, Eye, Award, ChevronRight } from 'lucide-react'

type Tela = 'login' | 'treino' | 'evolucao' | 'corpo' | 'perfil'
const ORDEM: Tela[] = ['login', 'treino', 'evolucao', 'corpo', 'perfil']
const ABAS: { k: Tela; label: string; Icon: typeof Dumbbell }[] = [
  { k: 'treino', label: 'Treino', Icon: Dumbbell },
  { k: 'evolucao', label: 'Evolução', Icon: TrendingUp },
  { k: 'corpo', label: 'Corpo', Icon: ScanLine },
  { k: 'perfil', label: 'Perfil', Icon: User },
]

/** Celular genérico com uma demonstração clicável do app do aluno (tudo desenhado em código, dados ilustrativos). */
export function PhoneMockup() {
  const [tela, setTela] = useState<Tela>('login')
  const [auto, setAuto] = useState(true)

  useEffect(() => {
    if (!auto) return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setTela((t) => ORDEM[(ORDEM.indexOf(t) + 1) % ORDEM.length]), 3800)
    return () => clearInterval(id)
  }, [auto])

  function ir(t: Tela) {
    setAuto(false)
    setTela(t)
  }

  return (
    <div className="relative mx-auto w-[270px] sm:w-[300px]">
      <style>{`
        @keyframes cq-pan{0%{transform:translate3d(-8%,-6%,0) scale(1.15)}50%{transform:translate3d(8%,6%,0) scale(1.3)}100%{transform:translate3d(-8%,-6%,0) scale(1.15)}}
        @keyframes cq-pulse{0%,100%{opacity:.35}50%{opacity:.75}}
        @keyframes cq-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        .cq-in{animation:cq-in .35s ease both}
        @media (prefers-reduced-motion: reduce){.cq-in,.cq-bg,.cq-pulse{animation:none!important}}
      `}</style>
      <div className="absolute -inset-10 rounded-full blur-3xl opacity-60" style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--gold) 45%, transparent), transparent 70%)' }} aria-hidden />
      <div className="relative rounded-[2.6rem] bg-[#0b0b0b] p-[10px] shadow-[0_30px_80px_rgba(0,0,0,0.6)] ring-1 ring-white/15">
        <div className="relative rounded-[2.1rem] overflow-hidden bg-[var(--black)] aspect-[9/19] flex flex-col" aria-label="Demonstração interativa do aplicativo CONQUER FIT">
          <div className="absolute top-2 left-1/2 -translate-x-1/2 w-20 h-5 rounded-full bg-black z-20" aria-hidden />

          {tela === 'login' ? (
            <div key="login" className="cq-in relative flex-1 flex flex-col justify-center px-5 overflow-hidden">
              <div className="cq-bg absolute -inset-1/4" style={{ animation: 'cq-pan 14s ease-in-out infinite', background: 'radial-gradient(circle at 25% 20%, rgba(198,164,92,.55), transparent 40%), radial-gradient(circle at 80% 75%, rgba(224,199,143,.35), transparent 45%), radial-gradient(circle at 60% 30%, rgba(120,20,20,.45), transparent 40%)' }} aria-hidden />
              <div className="cq-pulse absolute inset-0 bg-black/55" style={{ animation: 'cq-pulse 5s ease-in-out infinite' }} aria-hidden />
              <div className="relative text-center mb-5">
                <p className="text-[19px] font-black tracking-tight font-[family-name:var(--font-heading)]">CONQUER <span className="text-[var(--gold)]">FIT</span></p>
                <p className="text-[9px] text-[var(--gray-text)] mt-0.5">Plataforma Fitness</p>
              </div>
              <div className="relative rounded-2xl bg-[var(--graphite)]/90 border border-[var(--gray-dark)] p-3.5 backdrop-blur">
                <p className="text-[12px] font-black mb-2.5 font-[family-name:var(--font-heading)]">Entrar na Plataforma</p>
                <p className="text-[8px] text-[var(--gray-text)] mb-1">E-mail</p>
                <div className="rounded-lg bg-[var(--gray-dark)] px-2.5 py-2 text-[9px] text-[var(--gray-text)] mb-2">seu@email.com</div>
                <p className="text-[8px] text-[var(--gray-text)] mb-1">Senha</p>
                <div className="rounded-lg bg-[var(--gray-dark)] px-2.5 py-2 text-[9px] text-[var(--gray-text)] mb-3 flex justify-between items-center">••••••••<Eye className="w-3 h-3" /></div>
                <button type="button" onClick={() => ir('treino')} className="w-full rounded-lg bg-[var(--gold)] text-black text-[10px] font-bold uppercase tracking-wider py-2">Entrar</button>
              </div>
              <p className="relative text-center text-[8px] text-[var(--gray-text)] mt-3">Toque em Entrar para ver o app</p>
            </div>
          ) : (
            <>
              <div className="pt-9 px-4 pb-2 flex items-center justify-between">
                <span className="text-[13px] font-black tracking-tight font-[family-name:var(--font-heading)]">CONQUER <span className="text-[var(--gold)]">FIT</span></span>
                <span className="w-7 h-7 rounded-full bg-[var(--graphite)] border border-[var(--gray-dark)] flex items-center justify-center"><User className="w-3.5 h-3.5 text-[var(--gray-text)]" /></span>
              </div>
              <div key={tela} className="cq-in flex-1 px-4 overflow-hidden">
                {tela === 'treino' && <Treino />}
                {tela === 'evolucao' && <Evolucao />}
                {tela === 'corpo' && <Corpo />}
                {tela === 'perfil' && <Perfil />}
              </div>
              <nav className="grid grid-cols-4 border-t border-[var(--gray-dark)] bg-[var(--graphite)] py-1.5" aria-label="Menu do app de demonstração">
                {ABAS.map(({ k, label, Icon }) => (
                  <button key={k} type="button" onClick={() => ir(k)} aria-current={tela === k} className={`flex flex-col items-center gap-0.5 py-1 text-[9px] ${tela === k ? 'text-[var(--gold)]' : 'text-[var(--gray-text)]'}`}>
                    <Icon className="w-4 h-4" />{label}
                  </button>
                ))}
              </nav>
            </>
          )}
        </div>
      </div>
      <p className="text-center text-xs text-[var(--gray-text)] mt-4">Demonstração com dados e corpo ilustrativos. Toque no menu do celular.</p>
    </div>
  )
}

function Treino() {
  const itens = [['Supino reto', '4 × 10', true], ['Crucifixo inclinado', '3 × 12', true], ['Tríceps na polia', '3 × 12', true], ['Desenvolvimento', '4 × 10', false], ['Elevação lateral', '3 × 15', false]] as const
  return (
    <>
      <p className="text-[10px] uppercase tracking-widest text-[var(--gray-text)]">Treino de hoje</p>
      <p className="text-lg font-black leading-tight font-[family-name:var(--font-heading)]">Treino A</p>
      <p className="text-[11px] text-[var(--gray-text)]">Peito, ombros e tríceps</p>
      <div className="mt-3 rounded-2xl bg-[var(--gold)] text-black p-3 flex items-center gap-3">
        <span className="w-9 h-9 rounded-xl bg-black/15 flex items-center justify-center"><Flame className="w-4 h-4" /></span>
        <div className="flex-1"><p className="text-[11px] font-bold">3 de 5 exercícios</p><div className="mt-1 h-1.5 rounded-full bg-black/20 overflow-hidden"><div className="h-full w-3/5 bg-black rounded-full" /></div></div>
      </div>
      <ul className="mt-3 space-y-1.5">
        {itens.map(([n, d, ok]) => (
          <li key={n} className="flex items-center gap-2.5 rounded-xl bg-[var(--graphite)] border border-[var(--gray-dark)] px-3 py-2">
            <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${ok ? 'bg-[var(--gold)] text-black' : 'border border-[var(--gray-text)]'}`}>{ok && <Check className="w-3 h-3" />}</span>
            <span className="flex-1 text-[11px] font-semibold truncate">{n}</span><span className="text-[10px] text-[var(--gray-text)]">{d}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

function Evolucao() {
  const pts = [82, 81.2, 80.6, 79.9, 79.1, 78.6, 77.8]
  const w = 230, h = 90, min = 77, max = 83
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * w, h - ((v - min) / (max - min)) * h] as const)
  const d = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  return (
    <>
      <p className="text-[10px] uppercase tracking-widest text-[var(--gray-text)]">Sua evolução</p>
      <p className="text-lg font-black leading-tight font-[family-name:var(--font-heading)]">Últimos 3 meses</p>
      <div className="mt-3 rounded-2xl bg-[var(--graphite)] border border-[var(--gray-dark)] p-3">
        <div className="flex items-end justify-between mb-2"><div><p className="text-[9px] text-[var(--gray-text)]">Peso</p><p className="text-xl font-black font-[family-name:var(--font-heading)]">77,8 <span className="text-[10px] font-semibold text-[var(--gray-text)]">kg</span></p></div><span className="text-[10px] font-bold text-[var(--gold)]">− 4,2 kg</span></div>
        <svg viewBox={`-4 -6 ${w + 8} ${h + 12}`} className="w-full" aria-hidden>
          <path d={`${d} L${w} ${h} L0 ${h} Z`} fill="rgba(198,164,92,.14)" />
          <path d={d} fill="none" stroke="var(--gold)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {xy.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === xy.length - 1 ? 4 : 2.2} fill={i === xy.length - 1 ? 'var(--gold-light)' : 'var(--gold)'} />)}
        </svg>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {[['Gordura', '16,5%', '− 2,1%'], ['Massa magra', '64,9 kg', '+ 1,8 kg']].map(([t, v, c]) => (
          <div key={t} className="rounded-xl bg-[var(--graphite)] border border-[var(--gray-dark)] p-2.5"><p className="text-[9px] text-[var(--gray-text)]">{t}</p><p className="text-sm font-black">{v}</p><p className="text-[9px] text-[var(--gold)] font-bold">{c}</p></div>
        ))}
      </div>
    </>
  )
}

function Corpo() {
  const [modo, setModo] = useState<'lean' | 'fat'>('lean')
  const V = {
    lean: { t: 'Massa magra segmentar', bd: '3,6', be: '3,5', tr: '28,1', pd: '10,2', pe: '10,1', cor: '#E0C78F' },
    fat: { t: 'Gordura segmentar', bd: '0,6', be: '0,6', tr: '4,9', pd: '1,8', pe: '1,8', cor: '#C6A45C' },
  }[modo]
  const body = (
    <>
      <circle cx="100" cy="30" r="15" />
      <rect x="92" y="42" width="16" height="12" rx="4" />
      <path d="M68 58 Q100 50 132 58 L128 146 Q100 154 72 146 Z" />
      <rect x="44" y="58" width="19" height="92" rx="9.5" transform="rotate(7 53 58)" />
      <rect x="137" y="58" width="19" height="92" rx="9.5" transform="rotate(-7 147 58)" />
      <rect x="73" y="148" width="25" height="118" rx="12" />
      <rect x="102" y="148" width="25" height="118" rx="12" />
    </>
  )
  const lbl = (x: number, y: number, a: 'start' | 'end', t: string, v: string) => (
    <g key={t}><text x={x} y={y} textAnchor={a} fontSize="7" fill="#B8B8B8">{t}</text><text x={x} y={y + 11} textAnchor={a} fontSize="11" fontWeight="800" fill={V.cor}>{v} <tspan fontSize="6.5" fontWeight="500" fill="#B8B8B8">kg</tspan></text></g>
  )
  return (
    <>
      <p className="text-[10px] uppercase tracking-widest text-[var(--gray-text)]">Ficha de evolução</p>
      <p className="text-[15px] font-black leading-tight font-[family-name:var(--font-heading)]">{V.t}</p>
      <div className="mt-2 flex gap-1 rounded-lg bg-black/60 p-0.5 text-[9px] font-semibold w-fit">
        {(['lean', 'fat'] as const).map((k) => <button key={k} type="button" onClick={() => setModo(k)} className={`rounded-md px-2.5 py-1 ${modo === k ? 'bg-[var(--gold)] text-black' : 'text-[var(--gray-text)]'}`}>{k === 'lean' ? 'Massa magra' : 'Gordura'}</button>)}
      </div>
      <div className="relative mt-1 rounded-2xl border border-[var(--gray-dark)] bg-[#0B0F14] overflow-hidden">
        <svg viewBox="0 0 200 276" className="w-full" role="img" aria-label="Corpo em 3D com a divisão por regiões">
          <defs>
            <radialGradient id="cqv" cx="38%" cy="30%" r="80%"><stop offset="0" stopColor="#E0C78F" stopOpacity=".95" /><stop offset=".45" stopColor="#C6A45C" stopOpacity=".55" /><stop offset="1" stopColor="#3a2e12" stopOpacity=".9" /></radialGradient>
            <linearGradient id="cqs" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#E0C78F" stopOpacity="0" /><stop offset=".5" stopColor="#E0C78F" stopOpacity=".55" /><stop offset="1" stopColor="#E0C78F" stopOpacity="0" /></linearGradient>
            <clipPath id="cqc">{body}</clipPath>
          </defs>
          <g transform="translate(0 0)">
            <g fill="url(#cqv)" stroke="#E0C78F" strokeOpacity=".7" strokeWidth=".8">{body}</g>
            <g clipPath="url(#cqc)" stroke="#fff" strokeOpacity=".16" strokeWidth=".5" fill="none">
              {Array.from({ length: 16 }, (_, i) => <ellipse key={i} cx="100" cy={20 + i * 16} rx="70" ry="5" />)}
              <path d="M100 14V270M82 40V270M118 40V270" />
            </g>
            <g clipPath="url(#cqc)"><rect x="30" y="-30" width="140" height="30" fill="url(#cqs)" className="cq-scan"><animate attributeName="y" values="-30;276" dur="3.6s" repeatCount="indefinite" /></rect></g>
          </g>
          {lbl(6, 166, 'start', 'Braço direito', V.bd)}
          {lbl(194, 166, 'end', 'Braço esquerdo', V.be)}
          {lbl(194, 26, 'end', 'Tronco', V.tr)}
          {lbl(6, 210, 'start', 'Perna direita', V.pd)}
          {lbl(194, 210, 'end', 'Perna esquerda', V.pe)}
        </svg>
      </div>
    </>
  )
}

function Perfil() {
  return (
    <>
      <div className="flex flex-col items-center mt-2">
        <span className="w-16 h-16 rounded-full bg-[var(--graphite)] border-2 border-[var(--gold)] flex items-center justify-center"><User className="w-7 h-7 text-[var(--gold)]" /></span>
        <p className="mt-2 text-sm font-black font-[family-name:var(--font-heading)]">Aluno Exemplo</p>
        <p className="text-[10px] text-[var(--gray-text)]">Plano Mensal · ativo</p>
      </div>
      <ul className="mt-4 space-y-1.5">
        {[['Meus treinos', Dumbbell], ['Minhas conquistas', Award], ['Avisos do Jorge', Flame]].map(([t, I]) => { const Icon = I as typeof Dumbbell; return (
          <li key={t as string} className="flex items-center gap-3 rounded-xl bg-[var(--graphite)] border border-[var(--gray-dark)] px-3 py-2.5"><Icon className="w-4 h-4 text-[var(--gold)]" /><span className="flex-1 text-[11px] font-semibold">{t as string}</span><ChevronRight className="w-3.5 h-3.5 text-[var(--gray-text)]" /></li>
        ) })}
      </ul>
    </>
  )
}
