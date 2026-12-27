import { Suspense } from 'react'
import { ClientOnly } from '@/components/client-only'
import { AdminSidebar } from '@/components/layouts/admin-sidebar'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--black)]" />}>
    <div className="min-h-screen bg-[var(--black)]">
      <AdminSidebar />
      <main className="lg:ml-64 min-h-screen">
        <div className="p-6 pt-20 lg:p-8">
          <ClientOnly>{children}</ClientOnly>
        </div>
      </main>
    </div>
    </Suspense>
  )
}
