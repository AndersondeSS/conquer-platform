import { ButtonHTMLAttributes, forwardRef } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = '', variant = 'primary', size = 'md', children, ...props }, ref) => {
    const base = 'inline-flex items-center justify-center font-semibold uppercase tracking-wider transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed'
    
    const variants = {
      primary: 'bg-[var(--gold)] text-[var(--black)] hover:brightness-110 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(198,164,92,0.3)]',
      secondary: 'border border-[var(--gold)] text-[var(--gold)] bg-transparent hover:bg-[rgba(198,164,92,0.1)]',
      ghost: 'text-[var(--gray-text)] hover:text-[var(--white)] hover:bg-[var(--gray-dark)]',
      danger: 'bg-[var(--danger)] text-white hover:brightness-110',
    }

    const sizes = {
      sm: 'px-4 py-2 text-xs gap-1.5',
      md: 'px-6 py-3 text-sm gap-2',
      lg: 'px-8 py-4 text-sm gap-2.5',
    }

    return (
      <button
        ref={ref}
        className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      >
        {children}
      </button>
    )
  }
)

Button.displayName = 'Button'
export { Button }
