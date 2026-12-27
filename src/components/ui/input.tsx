import { InputHTMLAttributes, forwardRef } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, error, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-medium text-[var(--gray-text)] mb-2">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={`w-full bg-[var(--gray-dark)] border border-[var(--gray-dark)] text-[var(--white)] rounded-lg px-4 py-3 text-sm placeholder:text-[var(--gray-text)]/50 transition-colors ${
            error ? 'border-[var(--danger)]' : ''
          } ${className}`}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-[var(--danger)]">{error}</p>}
      </div>
    )
  }
)

Input.displayName = 'Input'
export { Input }
