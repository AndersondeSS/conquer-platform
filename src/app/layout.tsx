import type { Metadata, Viewport } from 'next'
import './globals.css'
import { getSiteSettings } from '@/lib/get-site-settings'
import { PwaRegister } from '@/components/shared/pwa'
import { SITE_URL } from '@/lib/site-url'

const TITLE = 'CONQUER FIT | Personal Trainer em Manaus — Jorge Hudson'
const DESC = 'Personal trainer em Manaus: treino personalizado, avaliação InBody e acompanhamento da sua evolução com Jorge Hudson. Agende sua avaliação.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESC,
  keywords: ['personal trainer Manaus', 'personal trainer', 'treino personalizado', 'avaliação InBody', 'musculação', 'Jorge Hudson', 'CONQUER FIT'],
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  openGraph: { type: 'website', locale: 'pt_BR', url: '/', siteName: 'CONQUER FIT', title: TITLE, description: DESC },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC },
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
