import type { Metadata, Viewport } from 'next'
import './globals.css'
import { getSiteSettings } from '@/lib/get-site-settings'
import { PwaRegister } from '@/components/shared/pwa'

export const metadata: Metadata = {
  title: 'CONQUER FIT | Personal Trainer Jorge Hudson',
  description: 'Plataforma fitness completa para treinos, avaliações e acompanhamento personalizado.',
  keywords: ['personal trainer', 'fitness', 'treino', 'Manaus', 'Jorge Hudson', 'CONQUER FIT'],
  manifest: '/manifest.webmanifest',
  applicationName: 'CONQUER FIT',
  appleWebApp: { capable: true, title: 'CONQUER FIT', statusBarStyle: 'black-translucent' },
  icons: { icon: [{ url: '/icons/favicon-64.png', sizes: '64x64', type: 'image/png' }, { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }], apple: '/icons/apple-touch-icon.png' },
}

export const viewport: Viewport = { themeColor: '#080808', width: 'device-width', initialScale: 1 }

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
        <PwaRegister />
      </body>
    </html>
  )
}
