import Link from 'next/link'

export default function RecuperarSenhaPage() {
  return (
    <div className="min-h-screen bg-[var(--black)] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="font-[family-name:var(--font-heading)] text-3xl font-bold">
            <span className="text-[var(--gold)]">CONQUER</span>
          </h1>
          <p className="text-[var(--gray-text)] text-sm mt-2">Recuperar senha</p>
        </div>

        <div className="bg-[var(--graphite)] border border-[var(--gray-dark)] rounded-2xl p-8">
          <p className="text-sm text-[var(--gray-text)] mb-6">
            Digite seu email e enviaremos um link para redefinir sua senha.
          </p>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-[var(--gray-text)] mb-1.5">Email</label>
              <input type="email" placeholder="seu@email.com" className="w-full bg-[var(--black)] border border-[var(--gray-dark)] text-white rounded-lg px-4 py-3 text-sm placeholder:text-[var(--gray-text)]/50 focus:border-[var(--gold)] focus:outline-none transition-colors" />
            </div>

            <button className="w-full bg-[var(--gold)] hover:bg-[var(--gold-light)] text-black font-semibold py-3 rounded-lg transition-colors">
              Enviar Link de Recuperação
            </button>
          </div>

          <p className="text-center text-sm text-[var(--gray-text)] mt-6">
            <Link href="/login" className="text-[var(--gold)] hover:underline">Voltar ao login</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
