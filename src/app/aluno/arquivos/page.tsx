'use client'

import { Archive } from 'lucide-react'
import { PageHeader, Empty } from '@/components/ui/form'
import { FilesPanel } from '@/components/shared/files-panel'
import { useStudent } from '@/lib/use-student'
import { useSession } from '@/lib/use-session'

export default function MeusArquivos() {
  const { me, ready } = useStudent()
  const { session } = useSession()
  if (!ready) return <Empty>Carregando...</Empty>
  if (!me) return <Empty>Seu cadastro ainda não foi vinculado ao personal.</Empty>
  return (<div><PageHeader icon={Archive} title="Arquivos" subtitle="Planos alimentares, exames médicos, planners e outros documentos" /><FilesPanel studentId={me.id} uploaderId={session?.userId} /></div>)
}
