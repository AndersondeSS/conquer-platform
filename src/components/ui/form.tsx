export const inputCls =
  'w-full bg-[var(--black)] border border-[var(--gray-dark)] text-[var(--white)] rounded-lg px-4 py-3 text-sm placeholder:text-[var(--gray-text)]/50 focus:border-[var(--gold)] focus:outline-none transition-colors'

export function Field({ label, children, className = '', hint }: { label: string; children: React.ReactNode; className?: string; hint?: string }) {
  return (
    <div className={className}>
      <label className="block text-sm text-[var(--gray-text)] mb-1.5">{label}</label>
      {children}
      {hint && <p className="text-xs text-[var(--gray-text)] mt-1">{hint}</p>}
    </div>
  )
}

export function Notice({ type, children }: { type: 'ok' | 'erro' | 'info'; children: React.ReactNode }) {
  const cls = type === 'ok' ? 'border-[var(--success)]/40 text-[var(--success)]' : type === 'erro' ? 'border-red-500/40 text-red-400' : 'border-[var(--gold)]/40 text-[var(--gold)]'
  return <div className={`p-3 rounded-lg text-sm border ${cls}`}>{children}</div>
}

export function PageHeader({ icon: Icon, title, subtitle, action }: { icon: React.ComponentType<{ className?: string }>; title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
      <div>
        <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] flex items-center gap-3">
          <Icon className="w-6 h-6 text-[var(--gold)]" />
          {title}
        </h1>
        {subtitle && <p className="text-sm text-[var(--gray-text)] mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="text-center text-sm text-[var(--gray-text)] py-12">{children}</div>
}
