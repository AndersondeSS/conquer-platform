'use client'

import { Camera } from 'lucide-react'
import { PageHeader, Empty } from '@/components/ui/form'
import { PhotosPanel } from '@/components/shared/photos-panel'
import { useStudent } from '@/lib/use-student'

export default function MeuProgresso() {
  const { me, ready } = useStudent()
  if (!ready) return <Empty>Carregando...</Empty>
  if (!me) return <Empty>Seu cadastro ainda não foi vinculado ao personal.</Empty>
  return (<div><PageHeader icon={Camera} title="Meu Progresso" subtitle="Fotos para o seu professor acompanhar sua evolução" /><PhotosPanel studentId={me.id} /></div>)
}
