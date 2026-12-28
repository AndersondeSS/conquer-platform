'use client'

import { useState } from 'react'
import { DatabaseBackup, Download } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Notice } from '@/components/ui/form'
import { useSession, useSupabase } from '@/lib/use-session'

// Tabelas incluídas no backup (não inclui inscrições de notificação nem arquivos do Storage).
const TABELAS = [
  'organizations', 'profiles', 'students', 'plans', 'payments', 'pix_settings', 'appointments',
  'assessments', 'progress_photos', 'student_files', 'exercises', 'exercise_media',
  'workout_plans', 'workout_exercises', 'workout_sessions', 'push_messages', 'push_message_hidden',
  'site_settings', 'wiki_articles',
]
const PAGINA = 1000

export function BackupDados() {
  const supabase = useSupabase()
  const { session, ready } = useSession()
  const [busy, setBusy] = useState(false)
  const [passo, setPasso] = useState('')
  const [msg, setMsg] = useState<{ t: 'ok' | 'erro'; s: string } | null>(null)

  const podeExportar = session?.role === 'owner' || session?.role === 'admin'

  async function lerTabela(nome: string): Promise<{ rows: unknown[]; erro?: string }> {
    const rows: unknown[] = []
    for (let ini = 0; ; ini += PAGINA) {
      let q = supabase.from(nome).select('*').range(ini, ini + PAGINA - 1)
      let r = await q.order('id', { ascending: true })
      if (r.error) { q = supabase.from(nome).select('*').range(ini, ini + PAGINA - 1); r = await q }
      if (r.error) return { rows, erro: r.error.message }
      rows.push(...(r.data ?? []))
      if (!r.data || r.data.length < PAGINA) break
    }
    return { rows }
  }

  async function exportar() {
    setBusy(true); setMsg(null)
    try {
      const dados: Record<string, unknown[]> = {}
      const contagem: Record<string, number> = {}
      const falhas: string[] = []
      for (const t of TABELAS) {
        setPasso(t)
        const { rows, erro } = await lerTabela(t)
        if (erro) { falhas.push(`${t}: ${erro}`); continue }
        dados[t] = rows; contagem[t] = rows.length
      }
      const agora = new Date()
      const arquivo = { sistema: 'CONQUER FIT', geradoEm: agora.toISOString(), geradoPor: session?.email ?? '', contagem, falhas, dados }
      const blob = new Blob([JSON.stringify(arquivo, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      const p = (n: number) => String(n).padStart(2, '0')
      a.href = url
      a.download = `conquer-backup-${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}-${p(agora.getHours())}${p(agora.getMinutes())}.json`
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 5000)
      const total = Object.values(contagem).reduce((s, n) => s + n, 0)
      setMsg(falhas.length
        ? { t: 'erro', s: `Backup gerado com ${total} registros, mas estas tabelas falharam: ${falhas.join(' | ')}` }
        : { t: 'ok', s: `Backup baixado: ${total} registros de ${Object.keys(dados).length} tabelas.` })
    } catch (e) {
      setMsg({ t: 'erro', s: `Não foi possível gerar o backup: ${e instanceof Error ? e.message : 'erro desconhecido'}` })
    } finally { setBusy(false); setPasso('') }
  }

  return (
    <Card>
      <h2 className="text-lg font-semibold mb-1 flex items-center gap-2"><DatabaseBackup className="w-5 h-5 text-[var(--gold)]" /> Backup dos dados</h2>
      <p className="text-sm text-[var(--gray-text)] mb-4">
        Baixa uma cópia de alunos, avaliações, treinos, cobranças, exercícios e configurações em um arquivo. Faça toda semana e guarde em local seguro (computador e Drive).
        O arquivo contém dados pessoais e a chave Pix: não compartilhe. Fotos e arquivos enviados não entram nesta cópia.
      </p>
      {!ready ? null : !podeExportar ? (
        <Notice type="info">Somente proprietário e administrador podem gerar o backup.</Notice>
      ) : (
        <div className="space-y-3">
          <Button onClick={exportar} disabled={busy}><Download className="w-4 h-4" /> {busy ? `Gerando… ${passo}` : 'Baixar backup agora'}</Button>
          {msg && <Notice type={msg.t}>{msg.s}</Notice>}
        </div>
      )}
    </Card>
  )
}
