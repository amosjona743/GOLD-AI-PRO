import { notFound } from 'next/navigation'
import { TradingTerminal } from '@/components/trading-terminal'

const pages = new Set(['login', 'register', 'forgot-password', 'dashboard', 'trade', 'ai-intelligence', 'market-analysis', 'smart-money', 'signals', 'economic-calendar', 'news', 'strategies', 'automation', 'positions', 'orders', 'trade-history', 'portfolio', 'risk-management', 'backtesting', 'performance', 'journal', 'broker', 'notifications', 'settings', 'security', 'help', 'admin'])

export default async function RoutePage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params
  const route = slug.at(-1)?.toLowerCase() ?? ''
  if (!pages.has(route)) notFound()
  return <TradingTerminal initialPage={route} />
}
