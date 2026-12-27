/** Marca CONQUER FIT */
export function Logo({ className = 'text-xl' }: { className?: string }) {
  return (
    <span className={`font-[family-name:var(--font-heading)] font-black tracking-tight leading-none whitespace-nowrap ${className}`}>
      CONQUER<span className="text-[var(--gold)]"> FIT</span>
    </span>
  )
}
