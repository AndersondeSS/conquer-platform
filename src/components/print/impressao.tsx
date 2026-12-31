'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Printer, X } from 'lucide-react'

/** Cor de destaque para papel (dourado mais escuro, legível quando impresso) */
export const OURO = '#9A7B2F'
/** Cores de situação para papel */
export const SIT_COR = { abaixo: '#2563eb', normal: '#16a34a', acima: '#ea580c' } as const

/**
 * Tela de impressão: mostra as folhas A4 numa prévia e imprime só elas (ou salva em PDF).
 * Acrescenta uma camada por cima da tela atual; nada da página por baixo é alterado.
 */
export function Impressao({ open, onClose, titulo, acoes, children }: { open: boolean; onClose: () => void; titulo: string; acoes?: ReactNode; children: ReactNode }) {
  const [zoom, setZoom] = useState(1)
  useEffect(() => {
    if (!open) return
    const fit = () => setZoom(Math.min(1, (window.innerWidth - 16) / 794))
    fit()
    window.addEventListener('resize', fit)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => { window.removeEventListener('resize', fit); window.removeEventListener('keydown', esc); document.body.style.overflow = prev }
  }, [open, onClose])
  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div id="print-root" className="fixed inset-0 z-[100] overflow-auto bg-neutral-400">
      <style>{'@page { size: A4 portrait; margin: 0; }'}</style>
      <div className="print-hide sticky top-0 z-10 flex flex-wrap items-center gap-2 bg-neutral-900 px-3 py-2 text-white shadow-lg">
        <p className="mr-auto min-w-0 truncate text-sm font-semibold">{titulo}</p>
        {acoes}
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-lg bg-[#C6A45C] px-4 py-2 text-sm font-semibold text-black"><Printer className="h-4 w-4" /> Imprimir / Salvar PDF</button>
        <button type="button" onClick={onClose} className="inline-flex items-center gap-1 rounded-lg border border-white/30 px-3 py-2 text-sm"><X className="h-4 w-4" /> Fechar</button>
      </div>
      <p className="print-hide px-4 pt-3 text-center text-xs text-neutral-800">Dica: na janela de impressão escolha papel A4, margens &quot;Nenhuma&quot; e marque &quot;Gráficos de fundo&quot; para sair com as cores. Para PDF, escolha &quot;Salvar como PDF&quot;.</p>
      <div className="print-zoom flex flex-col items-center gap-4 py-4" style={{ zoom }}>{children}</div>
    </div>,
    document.body,
  )
}

/** Uma folha A4 (210 x 297 mm) com cabeçalho e rodapé da marca */
export function Folha({ titulo, subtitulo, pagina, total, children }: { titulo: string; subtitulo?: string; pagina?: number; total?: number; children: ReactNode }) {
  return (
    <section className="folha relative bg-white text-neutral-900 shadow-xl" style={{ width: '210mm', height: '296mm', padding: '10mm 12mm 14mm', boxSizing: 'border-box', overflow: 'hidden', fontFamily: 'var(--font-body), Inter, system-ui, sans-serif' }}>
      <header className="flex items-end justify-between gap-4 pb-2" style={{ borderBottom: `2px solid ${OURO}` }}>
        <div>
          <p className="font-[family-name:var(--font-heading)] text-[22px] font-black leading-none tracking-tight text-neutral-950">CONQUER<span style={{ color: OURO }}> FIT</span></p>
          <p className="mt-1 text-[9px] uppercase tracking-[0.18em] text-neutral-500">Personal Trainer Jorge Hudson</p>
        </div>
        <div className="text-right">
          <h1 className="text-[15px] font-extrabold uppercase leading-tight tracking-tight text-neutral-950">{titulo}</h1>
          {subtitulo && <p className="text-[10px] text-neutral-600">{subtitulo}</p>}
        </div>
      </header>
      <div className="pt-3">{children}</div>
      <footer className="absolute inset-x-[12mm] bottom-[6mm] flex items-center justify-between text-[8.5px] text-neutral-500" style={{ borderTop: '1px solid #d4d4d4', paddingTop: '2mm' }}>
        <span>@j0rgehudson · WhatsApp (92) 98458-7740 · conquerfit.com.br</span>
        {pagina != null && <span>Página {pagina}{total ? ` de ${total}` : ''}</span>}
      </footer>
    </section>
  )
}

/** Título de seção dentro da folha */
export function Secao({ children, extra }: { children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="mb-1.5 mt-3 flex items-center justify-between gap-2 first:mt-0">
      <h2 className="text-[10.5px] font-extrabold uppercase tracking-[0.14em]" style={{ color: OURO }}>{children}</h2>
      <span className="h-px flex-1" style={{ background: '#e5e0d0' }} />
      {extra && <span className="text-[9px] text-neutral-500">{extra}</span>}
    </div>
  )
}

/** Campo rotulado (rótulo pequeno + valor) */
export function Campo({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return <div className={className}><p className="text-[8.5px] uppercase tracking-wider text-neutral-500">{label}</p><p className="text-[11.5px] font-semibold leading-tight text-neutral-950">{children}</p></div>
}
