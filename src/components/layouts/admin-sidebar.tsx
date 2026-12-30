'use client'

import Link from 'next/link'
import { Logo } from '@/components/shared/logo'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  LayoutDashboard,
  Activity,
  Users,
  ClipboardCheck,
  Dumbbell,
  Library,
  Calendar,
  DollarSign,
  UserCog,
  Settings,
  Bell,
  Star,
  Apple,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { useState } from 'react'

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/alunos', label: 'Alunos', icon: Users },
  { href: '/admin/avaliacoes', label: 'Avaliações', icon: ClipboardCheck },
  { href: '/admin/acompanhamento', label: 'Acompanhamento', icon: Activity },
  { href: '/admin/treinos', label: 'Treinos', icon: Dumbbell },
  { href: '/admin/nutricao', label: 'Nutrição e água', icon: Apple },
  { href: '/admin/exercicios', label: 'Exercícios', icon: Library },
  { href: '/admin/agenda', label: 'Agenda', icon: Calendar },
  { href: '/admin/financeiro', label: 'Financeiro', icon: DollarSign },
  { href: '/admin/equipe', label: 'Usuários', icon: UserCog },
  { href: '/admin/depoimentos', label: 'Depoimentos', icon: Star },
  { href: '/admin/avisos', label: 'Avisos', icon: Bell },
  { href: '/admin/configuracoes', label: 'Configurações', icon: Settings },
]

export function AdminSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  async function sair() {
    await createClient().auth.signOut()
    router.replace('/login')
    router.refresh()
  }
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-[var(--graphite)] rounded-lg border border-[var(--gray-dark)]"
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-30"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-64 bg-[var(--graphite)] border-r border-[var(--gray-dark)] z-40 flex flex-col transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Logo */}
        <div className="p-6 border-b border-[var(--gray-dark)]">
          <h1 className="text-xl font-bold font-[family-name:var(--font-heading)] tracking-widest">
            <Logo className="text-inherit" />
          </h1>
          <p className="text-xs text-[var(--gray-text)] mt-1">Painel Administrativo</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-6 py-3 text-sm transition-all ${
                  isActive
                    ? 'text-[var(--gold)] bg-[var(--gold)]/5 border-r-2 border-[var(--gold)]'
                    : 'text-[var(--gray-text)] hover:text-[var(--white)] hover:bg-white/5'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--gray-dark)]">
          <button onClick={sair} className="flex items-center gap-3 px-2 py-2 text-sm text-[var(--gray-text)] hover:text-[var(--danger)] transition-colors w-full">
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </aside>
    </>
  )
}
