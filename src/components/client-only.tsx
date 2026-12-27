'use client'

import { useEffect, useState } from 'react'

/** Renderiza os filhos só no navegador (as telas dependem de data/hora e login) */
export function ClientOnly({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted ? <>{children}</> : <div className="py-16 text-center text-sm text-[var(--gray-text)]">Carregando...</div>
}
