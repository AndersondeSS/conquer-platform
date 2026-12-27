import type { Metadata } from 'next'
import './globals.css'
import { getSiteSettings } from '@/lib/get-site-settings'

export const metadata: Metadata = {
  title: 'CONQUER FIT | Personal Trainer Jorge Hudson',
  description: 'Plataforma fitness completa para treinos, avaliações e acompanhamento personalizado.',
  keywords: ['personal trainer', 'fitness', 'treino', 'Manaus', 'Jorge Hudson', 'CONQUER FIT'],
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { theme } = await getSiteSettings()
  return (
    <html lang="pt-BR" data-ui={theme.ui} data-scheme={theme.scheme}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
              <style dangerouslySetInnerHTML={{ __html: `:root{--gold:${theme.accent};--gold-light:${theme.accent_light};--color-gold:${theme.accent};--color-gold-light:${theme.accent_light}}` }} />
      </head>
      <body className="bg-[var(--black)] text-[var(--white)] antialiased">
        {children}
      </body>
    </html>
  )
}
