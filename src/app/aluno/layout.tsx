'use client'

import Link from 'next/link'
import { Logo } from '@/components/shared/logo'
import { usePathname, useRouter } from 'next/navigation'
import { ClientOnly } from '@/components/client-only'
import { createClient } from '@/lib/supabase/client'
import { Home, Dumbbell, TrendingUp, ClipboardCheck, Calendar, User, LogOut, Menu, X, Camera, Archive, DollarSign, Play, Bell } from 'lucide-react'
import { Suspense, useState } from 'react'

const navItems = [
  { label: 'Início', href: '/aluno', icon: Home },
  { label: 'Meus Treinos', href: '/aluno/treinos', icon: Dumbbell },
  { label: 'Vídeos de Exercícios', href: '/aluno/exercicios', icon: Play },
  { label: 'Avaliações', href: '/aluno/avaliacoes', icon: ClipboardCheck },
  { label: 'Meu Progresso', href: '/aluno/progresso', icon: Camera },
  { label: 'Minha Evolução', href: '/aluno/evolucao', icon: TrendingUp },
  { label: 'Arquivos', href: '/aluno/arquivos', icon: Archive },
  { label: 'Faturas', href: '/aluno/financeiro', icon: DollarSign },
  { label: 'Agenda', href: '/aluno/agenda', icon: Calendar },
  { label: 'Avisos', href: '/avisos', icon: Bell },
  { label: 'Meu Perfil', href: '/aluno/perfil', icon: User },
]

export default function AlunoLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  async function sair() {
    await createClient().auth.signOut()
    router.replace('/login')
    router.refresh()
  }
  const [open, setOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[var(--black)]">
      {/* Mobile header */}
      <div className="lg:hidden flex items-center justify-between p-4 border-b border-[var(--gray-dark)]">
        <Link href="/aluno/treinos" className="font-[family-name:var(--font-heading)] font-bold text-lg">
          <Logo className="text-inherit" />
        </Link>
        <button onClick={() => setOpen(!open)}>
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 h-full w-64 bg-[var(--graphite)] border-r border-[var(--gray-dark)] z-40 transform transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 border-b border-[var(--gray-dark)]">
          <Link href="/aluno/treinos" className="font-[family-name:var(--font-heading)] font-bold text-xl">
            <Logo className="text-inherit" />
          </Link>
          <p className="text-xs text-[var(--gray-text)] mt-1">Portal do Aluno</p>
        </div>

        <nav className="p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = item.href === '/aluno' ? pathname === '/aluno' : pathname.startsWith(item.href)
            return (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  isActive ? 'bg-[var(--gold)]/10 text-[var(--gold)] border-l-2 border-[var(--gold)]' : 'text-[var(--gray-text)] hover:text-[var(--white)] hover:bg-white/5'
                }`}>
                <item.icon className="w-5 h-5" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-[var(--gray-dark)]">
          <button onClick={sair} className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm text-[var(--gray-text)] hover:text-[var(--white)] hover:bg-white/5 w-full transition-colors">
            <LogOut className="w-5 h-5" />
            Sair
          </button>
        </div>
      </aside>

      {open && <div className="fixed inset-0 bg-black/60 z-30 lg:hidden" onClick={() => setOpen(false)} />}

      <main className="lg:ml-64 p-6 lg:p-8"><Suspense fallback={null}><ClientOnly>{children}</ClientOnly></Suspense></main>
    </div>
  )
}
