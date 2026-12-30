import { Star } from 'lucide-react'

/** Estrelas somente para exibir (nota de 0 a 5, aceita meia nota arredondada). */
export function Stars({ value, className = 'w-4 h-4' }: { value: number; className?: string }) {
  const full = Math.round(value)
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`Nota ${value.toFixed(1).replace('.', ',')} de 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`${className} ${i <= full ? 'fill-[var(--gold)] text-[var(--gold)]' : 'text-[var(--gray-dark)]'}`} />
      ))}
    </span>
  )
}
