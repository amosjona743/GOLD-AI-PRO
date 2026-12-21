import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'GOLD AI PRO — XAUUSD Trading Terminal',
    short_name: 'GOLD AI PRO',
    description: 'Professional gold trading workspace.',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#080C12',
    theme_color: '#080C12',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
  }
}
