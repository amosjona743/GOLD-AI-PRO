'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { createChart, ColorType, CandlestickSeries, LineSeries, AreaSeries, LineStyle, type IChartApi, type UTCTimestamp } from 'lightweight-charts'
import { Maximize2, Minimize2, WifiOff } from 'lucide-react'
import { z } from 'zod'
import type { MarketBar, MarketSnapshot, Timeframe } from '@/lib/api-contracts'
import { connectMarketFeed } from '@/lib/market-feed'

const timeframes: Timeframe[] = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1']
const overlays = ['MA 20', 'MA 50', 'MA 200', 'ATR', 'RSI', 'Tick volume', 'HH / HL', 'LH / LL', 'BOS', 'CHoCH', 'MSS', 'Buy-side liquidity', 'Sell-side liquidity', 'Equal highs / lows', 'Liquidity sweeps', 'Bullish order blocks', 'Bearish order blocks', 'Breaker blocks', 'Mitigation blocks', 'Fair value gaps', 'Premium / discount', 'OTE', 'Previous day high / low', 'Previous week high / low', 'Asian session', 'London session', 'New York session']
const emptyBars: MarketBar[] = []
const emptyAnnotations: ChartAnnotation[] = []
const marketBarSchema = z.object({
  time: z.number().int().positive(),
  open: z.number().finite().positive(),
  high: z.number().finite().positive(),
  low: z.number().finite().positive(),
  close: z.number().finite().positive(),
  volume: z.number().finite().nonnegative().optional(),
}).refine((bar) => bar.low <= Math.min(bar.open, bar.close) && bar.high >= Math.max(bar.open, bar.close) && bar.high >= bar.low)
const barsEnvelopeSchema = z.object({ data: z.array(marketBarSchema), requestId: z.string(), asOf: z.string().datetime() })
const annotationSchema = z.object({ type: z.enum(['entry', 'stop-loss', 'take-profit', 'structure', 'liquidity', 'support', 'resistance', 'swing']), price: z.number().finite().positive(), label: z.string().min(1).max(80) })
const annotationsEnvelopeSchema = z.object({ data: z.array(annotationSchema), requestId: z.string(), asOf: z.string().datetime() })

export type ChartAnnotation = z.infer<typeof annotationSchema>

export function ChartPanel({ annotations = emptyAnnotations }: { annotations?: ChartAnnotation[] }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const liveUpdateRef = useRef<(bar: MarketBar) => void>(() => undefined)
  const [timeframe, setTimeframe] = useState<Timeframe>('H1')
  const [chartType, setChartType] = useState<'Candles' | 'Line' | 'Area'>('Candles')
  const [expanded, setExpanded] = useState(false)
  const [enabledOverlays, setEnabledOverlays] = useState<string[]>([])
  const [feedStatus, setFeedStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'invalid-message' | 'unconfigured'>('unconfigured')
  const [snapshot, setSnapshot] = useState<MarketSnapshot | null>(null)
  const [hasLiveBars, setHasLiveBars] = useState(false)
  const marketApiEnabled = process.env.NEXT_PUBLIC_MARKET_API_ENABLED === 'true'
  const feedUrl = process.env.NEXT_PUBLIC_MARKET_FEED_URL

  const historyQuery = useQuery({
    queryKey: ['market', 'XAUUSD', 'candles', timeframe],
    enabled: marketApiEnabled,
    staleTime: 10_000,
    refetchInterval: marketApiEnabled ? 20_000 : false,
    queryFn: async () => {
      const response = await fetch(`/api/v1/market/xauusd/candles?timeframe=${timeframe}&limit=500`, { cache: 'no-store' })
      if (!response.ok) throw new Error('Market history request failed')
      const result = barsEnvelopeSchema.safeParse(await response.json())
      if (!result.success) throw new Error('Market history response failed validation')
      for (let index = 1; index < result.data.data.length; index += 1) {
        if (result.data.data[index - 1].time >= result.data.data[index].time) throw new Error('Market candles must be ordered and unique')
      }
      return result.data.data
    },
  })
  const structureQuery = useQuery({
    queryKey: ['market', 'XAUUSD', 'annotations', timeframe],
    enabled: marketApiEnabled,
    staleTime: 10_000,
    refetchInterval: marketApiEnabled ? 20_000 : false,
    queryFn: async () => {
      const response = await fetch(`/api/v1/market/xauusd/annotations?timeframe=${timeframe}`, { cache: 'no-store' })
      if (!response.ok) throw new Error('Market annotation request failed')
      const result = annotationsEnvelopeSchema.safeParse(await response.json())
      if (!result.success) throw new Error('Market annotation response failed validation')
      return result.data.data
    },
  })

  const historyBars = historyQuery.data ?? emptyBars
  const chartAnnotations = useMemo(() => [...annotations, ...(structureQuery.data ?? emptyAnnotations)], [annotations, structureQuery.data])

  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const chart = createChart(element, {
      width: element.clientWidth,
      height: element.clientHeight,
      layout: { background: { type: ColorType.Solid, color: '#101720' }, textColor: '#94a3b8', fontFamily: 'var(--font-geist-mono), monospace' },
      grid: { vertLines: { color: '#26303b' }, horzLines: { color: '#26303b' } },
      crosshair: { mode: 0 },
      rightPriceScale: { borderColor: '#26303b' },
      timeScale: { borderColor: '#26303b', timeVisible: true },
      handleScroll: true,
      handleScale: true,
    })
    chartRef.current = chart
    const timeseries = historyBars.map((bar) => ({ ...bar, time: bar.time as UTCTimestamp }))
    let updateLiveBar: (bar: MarketBar) => void = () => undefined
    if (chartType === 'Candles') {
      const series = chart.addSeries(CandlestickSeries, { upColor: '#22c997', downColor: '#ef6464', borderVisible: false, wickUpColor: '#22c997', wickDownColor: '#ef6464' })
      series.setData(timeseries)
      updateLiveBar = (bar) => series.update({ ...bar, time: bar.time as UTCTimestamp })
      addAnnotations(series, chartAnnotations)
    } else if (chartType === 'Line') {
      const series = chart.addSeries(LineSeries, { color: '#d6b66e', lineWidth: 2 })
      series.setData(timeseries.map(({ time, close }) => ({ time, value: close })))
      updateLiveBar = (bar) => series.update({ time: bar.time as UTCTimestamp, value: bar.close })
      addAnnotations(series, chartAnnotations)
    } else {
      const series = chart.addSeries(AreaSeries, { lineColor: '#d6b66e', topColor: '#d6b66e33', bottomColor: '#d6b66e00', lineWidth: 2 })
      series.setData(timeseries.map(({ time, close }) => ({ time, value: close })))
      updateLiveBar = (bar) => series.update({ time: bar.time as UTCTimestamp, value: bar.close })
      addAnnotations(series, chartAnnotations)
    }
    const movingAverages: Array<[string, number, string]> = [['MA 20', 20, '#d6b66e'], ['MA 50', 50, '#d6b66eaa'], ['MA 200', 200, '#d6b66e77']]
    for (const [name, period, color] of movingAverages) {
      if (!enabledOverlays.includes(name)) continue
      const series = chart.addSeries(LineSeries, { color, lineWidth: 1, crosshairMarkerVisible: false, priceLineVisible: false, lastValueVisible: false })
      series.setData(calculateMovingAverage(historyBars, period))
    }
    liveUpdateRef.current = updateLiveBar
    const observer = new ResizeObserver(([entry]) => {
      if (entry) chart.applyOptions({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      liveUpdateRef.current = () => undefined
      chart.remove()
      chartRef.current = null
    }
  }, [expanded, chartType, historyBars, chartAnnotations, enabledOverlays])

  useEffect(() => {
    if (!feedUrl) {
      setFeedStatus('unconfigured')
      setSnapshot(null)
      return
    }
    setFeedStatus('connecting')
    try {
      return connectMarketFeed(feedUrl, (message) => {
        if (message.type === 'snapshot') setSnapshot(message.data)
        if (message.type === 'bar' && message.timeframe === timeframe) {
          liveUpdateRef.current(message.data)
          setHasLiveBars(true)
        }
      }, (status) => {
        setFeedStatus(status)
        if (status !== 'connected') setSnapshot(null)
      })
    } catch {
      setFeedStatus('disconnected')
      setSnapshot(null)
    }
  }, [feedUrl, timeframe])

  const hasChartData = historyBars.length > 0 || hasLiveBars
  const feedLabel = snapshot
    ? `Bid ${snapshot.bid.toFixed(2)} · ${snapshot.source} · ${new Date(snapshot.asOf).toLocaleTimeString()}`
    : feedStatus === 'connected' ? 'Live feed connected · waiting for candles'
      : feedStatus === 'invalid-message' ? 'Feed payload rejected'
        : historyBars.length > 0 ? 'Historical data loaded · live feed unavailable'
          : historyQuery.isFetching ? 'Loading validated candle history…'
            : historyQuery.isError ? 'Market data request failed'
              : 'Data feed unavailable'
  const selectedCalculations = enabledOverlays.filter((name) => ['ATR', 'RSI', 'Tick volume'].includes(name))

  return (
    <section className={`chart-panel ${expanded ? 'chart-expanded' : ''}`} aria-label="XAUUSD price chart">
      <div className="chart-toolbar">
        <div className="chart-market"><span className="symbol-mark">Au</span><div><strong>XAUUSD</strong><span className="muted-label">Gold / U.S. Dollar</span></div></div>
        <div className="chart-controls">
          <select aria-label="Chart type" value={chartType} onChange={(event) => setChartType(event.target.value as typeof chartType)}><option>Candles</option><option>Line</option><option>Area</option></select>
          <button className="icon-button chart-expand" aria-label={expanded ? 'Exit full screen chart' : 'Expand chart'} onClick={() => setExpanded(!expanded)}>{expanded ? <Minimize2 /> : <Maximize2 />}</button>
        </div>
      </div>
      <div className="chart-subbar"><div className="timeframe-list" aria-label="Chart timeframe">{timeframes.map((item) => <button key={item} className={timeframe === item ? 'timeframe active' : 'timeframe'} aria-pressed={timeframe === item} onClick={() => { setHasLiveBars(false); setTimeframe(item) }}>{item}</button>)}</div><span className="data-state">{!hasChartData && <WifiOff size={13} />}{feedLabel}</span></div>
      <details className="overlay-menu"><summary>Indicators &amp; structure <span>{enabledOverlays.length} selected</span></summary><div className="overlay-controls">{overlays.map((overlay) => { const active = enabledOverlays.includes(overlay); return <button key={overlay} type="button" aria-pressed={active} className={active ? 'overlay-chip active' : 'overlay-chip'} onClick={() => setEnabledOverlays((current) => active ? current.filter((item) => item !== overlay) : [...current, overlay])}>{overlay}</button> })}<p>Moving averages and calculated indicators use validated candles. Structure annotations require a verified market-analysis response; no sample levels are shown.</p></div></details>
      <div className="chart-canvas-wrap"><div ref={containerRef} className="chart-canvas" /><div className="chart-empty" hidden={hasChartData}><span className="empty-icon"><WifiOff size={17} /></span><strong>{historyQuery.isError ? 'Market data unavailable' : historyQuery.isSuccess ? 'No verified candles returned' : 'Market data not connected'}</strong><span>{historyQuery.isError ? 'The configured history service failed or returned invalid data.' : historyQuery.isSuccess ? 'The configured provider returned an empty interval. No placeholder series is generated.' : 'Connect a validated market-data provider to load XAUUSD candles.'}</span><span className="empty-footnote">Chart controls ready · {timeframe} · {chartType}</span></div></div>
      {selectedCalculations.length > 0 && <div className="indicator-strip" aria-live="polite">{selectedCalculations.map((name) => <div className="indicator-value" key={name}><span>{name}</span><b>{indicatorValue(name, historyBars)}</b></div>)}</div>}
    </section>
  )
}

function calculateMovingAverage(bars: MarketBar[], period: number) {
  if (bars.length < period) return []
  const points: Array<{ time: UTCTimestamp; value: number }> = []
  let total = 0
  bars.forEach((bar, index) => {
    total += bar.close
    if (index >= period) total -= bars[index - period].close
    if (index >= period - 1) points.push({ time: bar.time as UTCTimestamp, value: total / period })
  })
  return points
}

function indicatorValue(name: string, bars: MarketBar[]) {
  if (name === 'Tick volume') {
    const volume = bars.at(-1)?.volume
    return volume === undefined ? 'Not supplied' : volume.toLocaleString()
  }
  if (name === 'ATR') {
    if (bars.length < 15) return 'Need 15 candles'
    const values = bars.slice(-14).map((bar, index) => {
      const previous = bars[bars.length - 15 + index]?.close ?? bar.close
      return Math.max(bar.high - bar.low, Math.abs(bar.high - previous), Math.abs(bar.low - previous))
    })
    return (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2)
  }
  if (bars.length < 15) return 'Need 15 candles'
  const changes = bars.slice(-14).map((bar, index) => bar.close - bars[bars.length - 15 + index].close)
  const gains = changes.filter((change) => change > 0).reduce((sum, change) => sum + change, 0) / changes.length
  const losses = changes.filter((change) => change < 0).reduce((sum, change) => sum + Math.abs(change), 0) / changes.length
  return losses === 0 ? '100.0' : (100 - 100 / (1 + gains / losses)).toFixed(1)
}

function addAnnotations(series: { createPriceLine: (options: { price: number; color: string; lineWidth: 1; lineStyle: LineStyle; axisLabelVisible: true; title: string }) => unknown }, annotations: ChartAnnotation[]) {
  for (const annotation of annotations) {
    if (!Number.isFinite(annotation.price) || annotation.price <= 0) continue
    const color = annotation.type === 'stop-loss' ? '#ef6464' : annotation.type === 'take-profit' ? '#22c997' : '#d6b66e'
    series.createPriceLine({ price: annotation.price, color, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true, title: annotation.label.slice(0, 80) })
  }
}
