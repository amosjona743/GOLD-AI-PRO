import { Analytics } from '@vercel/analytics/next'
import { AppProviders } from '@/components/app-providers'
import { PwaRegistration } from '@/components/pwa-registration'
import type { Metadata, Viewport } from 'next'
import { Geist, JetBrains_Mono } from 'next/font/google'
import './globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: { default: 'GOLD AI PRO · Trading Terminal', template: '%s | GOLD AI PRO' },
  description: 'A professional XAUUSD trading workspace with market analysis, risk controls, and secure broker integration contracts.',
  applicationName: 'GOLD AI PRO',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'GOLD AI PRO', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icon.svg', apple: '/icon.svg' },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#080C12',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${geistSans.variable} ${geistMono.variable} bg-background`}><body className="font-sans antialiased"><AppProviders><PwaRegistration />{children}</AppProviders>{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
