import { z } from 'zod'
import type { FeedMessage } from './api-contracts'

const snapshot = z.object({
  type: z.literal('snapshot'),
  data: z.object({
    symbol: z.literal('XAUUSD'),
    bid: z.number().finite().positive(),
    ask: z.number().finite().positive(),
    spread: z.number().finite().nonnegative(),
    asOf: z.string().datetime(),
    source: z.string().min(1).max(120),
  }).refine((quote) => quote.ask >= quote.bid && Math.abs((quote.ask - quote.bid) - quote.spread) <= Math.max(0.01, quote.ask * 0.0001)),
})

const bar = z.object({
  type: z.literal('bar'),
  symbol: z.literal('XAUUSD'),
  timeframe: z.enum(['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1']),
  asOf: z.string().datetime(),
  source: z.string().min(1).max(120),
  data: z.object({
    time: z.number().int().positive(),
    open: z.number().finite().positive(),
    high: z.number().finite().positive(),
    low: z.number().finite().positive(),
    close: z.number().finite().positive(),
    volume: z.number().finite().nonnegative().optional(),
  }).refine((candle) => candle.low <= Math.min(candle.open, candle.close) && candle.high >= Math.max(candle.open, candle.close) && candle.high >= candle.low),
})

const heartbeat = z.object({ type: z.literal('heartbeat'), asOf: z.string().datetime() })
const feedMessage = z.discriminatedUnion('type', [snapshot, bar, heartbeat])

export function parseMarketFeedMessage(payload: string): FeedMessage | null {
  if (payload.length > 262_144) return null
  try {
    const result = feedMessage.safeParse(JSON.parse(payload))
    if (!result.success) return null
    const asOf = result.data.type === 'snapshot' ? result.data.data.asOf : result.data.asOf
    const age = Date.now() - Date.parse(asOf)
    if (age > 120_000 || age < -5_000) return null
    return result.data
  } catch {
    return null
  }
}

export function connectMarketFeed(
  url: string,
  onMessage: (message: FeedMessage) => void,
  onStatus: (status: 'connecting' | 'connected' | 'disconnected' | 'invalid-message') => void,
) {
  const endpoint = new URL(url)
  if (endpoint.protocol !== 'wss:' || endpoint.username || endpoint.password || endpoint.search) {
    throw new Error('Market data must use a credential-free WSS endpoint.')
  }

  onStatus('connecting')
  const socket = new WebSocket(endpoint)
  socket.addEventListener('open', () => {
    onStatus('connected')
    socket.send(JSON.stringify({ type: 'subscribe', symbol: 'XAUUSD', timeframes: ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1'] }))
  })
  socket.addEventListener('message', (event: MessageEvent<unknown>) => {
    if (typeof event.data !== 'string') {
      onStatus('invalid-message')
      return
    }
    const message = parseMarketFeedMessage(event.data)
    if (!message) {
      onStatus('invalid-message')
      return
    }
    onStatus('connected')
    onMessage(message)
  })
  socket.addEventListener('close', () => onStatus('disconnected'))
  socket.addEventListener('error', () => onStatus('disconnected'))

  return () => socket.close(1000, 'Client disconnected')
}
