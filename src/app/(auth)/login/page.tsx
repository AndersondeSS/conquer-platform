'use client'

import { useEffect, useState } from 'react'
import { Logo } from '@/components/shared/logo'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Eye, EyeOff } from 'lucide-react'
import { waLink } from '@/lib/site-config'
import { SystemVideoBackdrop, SystemSidePanel } from '@/components/shared/system-video'

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const [wa, setWa] = useState('https://wa.me/5592984587740')
  useEffect(() => {
    createClient().from('site_settings').select('value').eq('key', 'contact').maybeSingle().then(({ data }) => {
      const w = (data?.value as { whatsapp?: string } | undefined)?.whatsapp
      if (w) setWa(waLink(w))
    })
  }, [])
  useEffect(() => {
    if (new URLSearchParams(location.search).get('erro') === 'bloqueado') { setError('Seu acesso está bloqueado. Fale com o seu personal.'); createClient().auth.signOut() }
  }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const form = new FormData(e.currentTarget)
    const supabase = createClient()
    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: String(form.get('email')).trim(),
      password: String(form.get('password')),
    })
    if (authError || !data.user) {
      setError('E-mail ou senha incorretos.')
      setLoading(false)
      return
    }
    const { data: profile } = await supabase.from('profiles').select('role, is_active').eq('id', data.user.id).maybeSingle()
    if (profile?.is_active === false) {
      await supabase.auth.signOut()
      setError('Seu acesso está bloqueado. Fale com o seu personal.')
      setLoading(false)
      return
    }
    router.replace(profile?.role === 'student' ? '/aluno' : '/admin')
    router.refresh()
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[var(--black)]">
     <div className="relative flex items-center justify-center px-4 py-10 overflow-hidden">
      <div className="lg:hidden"><SystemVideoBackdrop /></div>
      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold font-[family-name:var(--font-heading)] tracking-[0.3em]">
            <Logo className="text-inherit" />
          </h1>
          <p className="text-sm text-[var(--gray-text)] mt-2">
            Plataforma Fitness by Jorge Hudson
          </p>
        </div>

        {/* Card */}
        <div className="bg-[var(--graphite)] rounded-2xl border border-[var(--gray-dark)] p-8">
          <h2 className="text-xl font-semibold font-[family-name:var(--font-heading)] mb-6">
            Entrar na Plataforma
          </h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="E-mail"
              name="email"
              type="email"
              placeholder="seu@email.com"
              required
            />

            <div className="relative">
              <Input
                label="Senha"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-9 text-[var(--gray-text)] hover:text-[var(--white)] transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 text-[var(--gray-text)]">
                <input type="checkbox" className="rounded border-[var(--gray-dark)]" />
                Lembrar-me
              </label>
              <Link href="/recuperar-senha" className="text-[var(--gold)] hover:underline">
                Esqueceu a senha?
              </Link>
            </div>

            {error && <p className="text-sm text-red-400">{error}</p>}

            <Button type="submit" className="w-full rounded-lg" disabled={loading}>
              {loading ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-[var(--gray-text)]">
              Ainda não tem conta?{' '}
              <Link href="/registro" className="text-[var(--gold)] hover:underline">
                Fale com seu Personal
              </Link>
            </p>
          </div>
        </div>

        {/* WhatsApp */}
        <div className="text-center mt-6">
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-[var(--gray-text)] hover:text-[var(--gold)] transition-colors"
          >
            Precisa de ajuda? Fale no WhatsApp
          </a>
        </div>
      </div>
     </div>
     <SystemSidePanel />
    </div>
  )
}
