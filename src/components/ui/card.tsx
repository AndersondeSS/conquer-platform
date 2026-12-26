import { HTMLAttributes } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  hover?: boolean
}

export function Card({ className = '', hover = false, children, ...props }: CardProps) {
  return (
    <div
      className={`bg-[var(--graphite)] rounded-xl border border-[var(--gray-dark)] p-6 ${
        hover ? 'hover:border-[var(--gold)] hover:shadow-[0_0_20px_rgba(198,164,92,0.1)] transition-all duration-300' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}
