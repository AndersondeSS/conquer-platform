import Link from 'next/link'

export default function RegistroPage() {
  return (
    <div className="min-h-screen bg-[var(--black)] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="font-[family-name:var(--font-heading)] text-3xl font-bold">
            <span className="text-[var(--gold)]">CONQUER</span>
          </h1>
          <p className="text-[var(--gray-text)] text-sm mt-2">Crie sua conta</p>
        </div>

        <div className="bg-[var(--graphite)] border border-[var(--gray-dark)] rounded-2xl p-8">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1.5">Nome completo</label>
              <input type="text" placeholder="Seu nome" className="w-full bg-[var(--black)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm placeholder:text-[var(--gray-text)]/50 focus:border-[var(--gold)] focus:outline-none transition-colors" />
            </div>
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1.5">Email</label>
              <input type="email" placeholder="seu@email.com" className="w-full bg-[var(--black)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm placeholder:text-[var(--gray-text)]/50 focus:border-[var(--gold)] focus:outline-none transition-colors" />
            </div>
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1.5">Telefone</label>
              <input type="tel" placeholder="(92) 99999-0000" className="w-full bg-[var(--black)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm placeholder:text-[var(--gray-text)]/50 focus:border-[var(--gold)] focus:outline-none transition-colors" />
            </div>
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1.5">Senha</label>
              <input type="password" placeholder="Mínimo 8 caracteres" className="w-full bg-[var(--black)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm placeholder:text-[var(--gray-text)]/50 focus:border-[var(--gold)] focus:outline-none transition-colors" />
            </div>

            <button className="w-full bg-[var(--gold)] hover:bg-[var(--gold-light)] text-black font-semibold py-3 rounded-lg transition-colors mt-2">
              Criar Conta
            </button>
          </div>

          <p className="text-center text-sm text-[var(--gray-text)] mt-6">
            Já tem uma conta?{' '}
            <Link href="/login" className="text-[var(--gold)] hover:underline">Entrar</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
