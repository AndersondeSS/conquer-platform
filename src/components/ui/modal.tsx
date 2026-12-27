'use client'

import { X } from 'lucide-react'
import { useEffect } from 'react'

export function Modal({ open, title, onClose, children, wide = false }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 sm:p-8" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`w-full ${wide ? 'max-w-3xl' : 'max-w-xl'} bg-[var(--graphite)] border border-[var(--gray-dark)] rounded-2xl shadow-2xl my-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--gray-dark)]">
          <h2 className="text-lg font-semibold font-[family-name:var(--font-heading)]">{title}</h2>
          <button type="button" onClick={onClose} className="p-1 text-[var(--gray-text)] hover:text-[var(--white)]"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}
