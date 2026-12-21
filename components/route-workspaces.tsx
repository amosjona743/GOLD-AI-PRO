'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Activity, ArrowDownUp, CalendarDays, ChevronRight, CircleHelp, FileText, Filter, LockKeyhole, Radio, Search, ShieldCheck, ShieldX, WifiOff } from 'lucide-react'
import { ChartPanel } from './chart-panel'

type RouteWorkspaceProps = { page: string; setNotice: (value: string) => void }

const analysisTopics = [
  ['Technical structure', 'Trend, swing structure and multi-timeframe alignment'],
  ['Fundamental outlook', 'Macro drivers and sourced fundamental context'],
  ['Liquidity conditions', 'Spread, market depth and session liquidity'],
  ['Volatility regime', 'Volatility classification from verified bars'],
  ['News risk', 'Scheduled events and source timestamps'],
  ['Risk engine', 'Server-side policy and account authorization'],
]

const structureTopics = [
  ['Market structure', 'HH / HL · LH / LL · BOS · CHoCH · MSS'],
  ['Liquidity', 'Buy-side · Sell-side · equal highs/lows · sweeps'],
  ['Blocks', 'Order blocks · breaker blocks · mitigation blocks'],
  ['Imbalances', 'Fair value gaps · fill status · invalidation'],
  ['Dealing range', 'Premium / discount · OTE'],
  ['Sessions & levels', 'Asia · London · New York · PDH/PDL · PWH/PWL'],
]

const tableDefinitions: Record<string, { title: string; description: string; columns: string[]; empty: string }> = {
  positions: { title: 'Open positions', description: 'Positions are reconciled from the authorized broker account.', columns: ['Instrument', 'Side', 'Size', 'Entry', 'Stop loss', 'Take profit', 'P&L'], empty: 'No verified open positions' },
  orders: { title: 'Orders', description: 'Pending and completed orders, linked to broker execution status.', columns: ['Order ID', 'Instrument', 'Type', 'Size', 'Created', 'Status', 'Broker ref'], empty: 'No verified orders' },
  'trade-history': { title: 'Trade history', description: 'Closed trades with execution costs and broker reconciliation.', columns: ['Closed', 'Direction', 'Entry', 'Exit', 'Net P&L', 'Costs', 'Strategy'], empty: 'No verified trade records' },
}

function ConnectionState({ title, description }: { title: string; description: string }) {
  return <div className="route-empty"><span className="empty-icon"><WifiOff size={16} /></span><strong>{title}</strong><span>{description}</span></div>
}

function RecordsTable({ page }: { page: string }) {
  const definition = tableDefinitions[page]
  const [status, setStatus] = useState('All')
  return <section className="data-panel route-records"><div className="panel-heading"><div><span className="eyebrow">ACCOUNT RECORDS</span><h2>{definition.title}</h2></div><div className="route-filter-wrap"><label htmlFor="record-status"><Filter size={13} /><span className="sr-only">Filter by status</span></label><select id="record-status" className="filter-select" value={status} onChange={(event) => setStatus(event.target.value)}><option>All</option><option>Open</option><option>Pending</option><option>Closed</option></select></div></div><p className="route-description">{definition.description}</p><div className="responsive-table"><table><thead><tr>{definition.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody /></table><ConnectionState title={definition.empty} description={`Broker data is unavailable. ${status} records are not fabricated or inferred.`} /></div></section>
}

function CalendarWorkspace({ page }: { page: string }) {
  const [range, setRange] = useState('Today')
  const [impact, setImpact] = useState('All impact')
  const isCalendar = page === 'economic-calendar'
  return <div className="route-stack"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">{isCalendar ? 'EVENT MONITOR' : 'VERIFIED SOURCES'}</span><h2>{isCalendar ? 'Economic calendar' : 'Market news'}</h2></div><span className="unavailable-pill"><WifiOff size={12} /> Provider not connected</span></div><div className="route-toolbar">{isCalendar ? <><div className="segmented-control" role="group" aria-label="Calendar date range">{['Today', 'Tomorrow', 'This week'].map((item) => <button type="button" key={item} className={range === item ? 'selected' : ''} aria-pressed={range === item} onClick={() => setRange(item)}>{item}</button>)}</div><label className="filter-field"><span>Impact</span><select value={impact} onChange={(event) => setImpact(event.target.value)}><option>All impact</option><option>High</option><option>Medium</option><option>Low</option></select></label></> : <><label className="search-field"><Search size={14} /><input type="search" aria-label="Search market news" placeholder="Search verified headlines" /></label><label className="filter-field"><span>Range</span><select value={range} onChange={(event) => setRange(event.target.value)}><option>Today</option><option>24 hours</option><option>7 days</option></select></label></>}</div><ConnectionState title={isCalendar ? 'No verified events available' : 'No verified headlines available'} description={isCalendar ? `Calendar provider data for ${range.toLowerCase()} is not connected. No event times or impact labels are guessed.` : 'A vetted news provider is not connected. No headlines, sources or publication times are fabricated.'} /></section><section className="route-note"><ShieldCheck size={15} /><p>Time-zone conversion, source attribution and event-risk blackout windows require the verified provider feed and server-side policy.</p></section></div>
}

function StrategyWorkspace({ setNotice }: RouteWorkspaceProps) {
  return <div className="route-stack"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">STRATEGY LIBRARY</span><h2>Strategy definitions</h2></div><button className="outline-button" type="button" disabled title="Strategy storage is not connected">New strategy</button></div><p className="route-description">Versioned strategy rules, supported markets, allowed sessions and risk constraints.</p><div className="route-table-head"><span>Name</span><span>Version</span><span>Timeframes</span><span>Risk policy</span><span>Status</span></div><ConnectionState title="No strategies are connected" description="The strategy API and persistence layer are not configured. No default or sample strategy is presented as active." /><button type="button" className="route-text-action" onClick={() => setNotice('Strategy management requires a connected backend. No strategy was created or saved.')}>Why is strategy creation unavailable? <ChevronRight size={13} /></button></section><section className="route-note"><ShieldX size={15} /><p>Only server-validated, versioned strategies may be used by signal generation or automation.</p></section></div>
}

function PortfolioWorkspace() {
  const values = ['Balance', 'Equity', 'Free margin', 'Used margin', 'Margin level', 'Open exposure', 'Daily realized P&L', 'Floating P&L']
  return <div className="route-stack"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">ACCOUNT SUMMARY</span><h2>Portfolio overview</h2></div><span className="unavailable-pill">Unavailable · account not linked</span></div><div className="route-metric-grid">{values.map((value) => <div className="route-metric" key={value}><span>{value}</span><strong>—</strong><small>Waiting for verified account data</small></div>)}</div></section><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">ALLOCATION</span><h2>Exposure by instrument</h2></div></div><ConnectionState title="No portfolio exposure data" description="Connect an authorized broker account to review exposure and margin utilization." /></section></div>
}

function PerformanceWorkspace() {
  const metrics = ['Total return', 'Win rate', 'Profit factor', 'Expectancy', 'Max drawdown', 'Recovery factor', 'Sharpe ratio', 'Sortino ratio', 'Avg holding time', 'Consecutive losses', 'Total trades', 'Monthly return']
  return <div className="route-stack"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">PERFORMANCE</span><h2>Verified results</h2></div><span className="unavailable-pill">No reconciled history</span></div><div className="route-metric-grid">{metrics.map((metric) => <div className="route-metric" key={metric}><span>{metric}</span><strong>—</strong><small>Requires broker-reconciled trades</small></div>)}</div></section><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">EQUITY &amp; DRAWDOWN</span><h2>Performance curves</h2></div></div><ConnectionState title="No verified performance series" description="Curves are withheld until closed trades, costs and account history are reconciled." /></section></div>
}

function JournalWorkspace({ setNotice }: RouteWorkspaceProps) {
  const [range, setRange] = useState('All time')
  return <div className="route-stack"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">TRADE JOURNAL</span><h2>Execution notes</h2></div><button type="button" className="outline-button" onClick={() => setNotice('Journal entries cannot be saved until the authenticated journal API is connected.')}>New entry</button></div><div className="route-toolbar"><label className="search-field"><Search size={14} /><input aria-label="Search journal" type="search" placeholder="Search notes, tags or strategy" /></label><label className="filter-field"><span>Date</span><select value={range} onChange={(event) => setRange(event.target.value)}><option>All time</option><option>30 days</option><option>90 days</option></select></label></div><ConnectionState title="No journal entries" description={`No broker-verified trades or saved notes are available for ${range.toLowerCase()}.`} /></section><section className="route-note"><FileText size={15} /><p>Journal records will include execution costs, strategy version, AI rationale, market context, outcome, screenshots and mistake classification.</p></section></div>
}

function SettingsWorkspace({ page, setNotice }: RouteWorkspaceProps) {
  const isSecurity = page === 'security'
  const [enabled, setEnabled] = useState(false)
  return <div className="route-stack"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">{isSecurity ? 'IDENTITY & ACCESS' : 'PREFERENCES'}</span><h2>{isSecurity ? 'Security centre' : 'Workspace settings'}</h2></div><span className="unavailable-pill">Account service unavailable</span></div>{isSecurity ? <><div className="settings-row"><div><strong>Two-factor authentication</strong><p>Require a verified second factor for sensitive actions.</p></div><button className="outline-button" disabled aria-describedby="auth-backend-note">Set up authenticator</button></div><div className="settings-row"><div><strong>Active sessions</strong><p>Review and revoke signed-in devices.</p></div><span className="unavailable-pill">Not available</span></div><div className="settings-row"><div><strong>Trusted devices</strong><p>Device inventory and last-seen time.</p></div><span className="unavailable-pill">Not available</span></div><div className="settings-row"><div><strong>Security alerts</strong><p>Account and session notifications.</p></div><button type="button" className={enabled ? 'switch-toggle on' : 'switch-toggle'} role="switch" aria-label="Enable security alert preference" aria-checked={enabled} onClick={() => { setEnabled(!enabled); setNotice('This alert preference is temporary UI state only. It is not saved to an account.') }}><span /></button></div><p id="auth-backend-note" className="route-description">MFA enrollment and session revocation remain unavailable until secure authentication endpoints are connected.</p></> : <><div className="settings-row"><div><strong>Workspace currency</strong><p>Display currency from the authorized broker account.</p></div><span className="unavailable-pill">Not linked</span></div><div className="settings-row"><div><strong>Time zone</strong><p>Calendar, market sessions and trade history.</p></div><span className="unavailable-pill">Not configured</span></div><div className="settings-row"><div><strong>Compact market header</strong><p>Temporary preference for this session only.</p></div><button type="button" className={enabled ? 'switch-toggle on' : 'switch-toggle'} role="switch" aria-label="Toggle compact market header preference" aria-checked={enabled} onClick={() => { setEnabled(!enabled); setNotice('This setting is a temporary UI preference; account settings are not connected.') }}><span /></button></div></>}</section></div>
}

function NotificationWorkspace() {
  const [filter, setFilter] = useState('All')
  return <div className="route-stack"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">ALERT CENTRE</span><h2>Notifications</h2></div><span className="unavailable-pill">No notification service</span></div><div className="segmented-control route-segmented" role="group" aria-label="Notification filter">{['All', 'Unread', 'Security', 'Trading'].map((item) => <button type="button" key={item} className={filter === item ? 'selected' : ''} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}</div><ConnectionState title="No notifications available" description={`${filter} alerts will appear here when authenticated notification delivery is connected.`} /></section></div>
}

function AdminWorkspace() {
  const modules = ['User management & permissions', 'System health and error logs', 'Broker and market-data monitoring', 'AI model versions and strategy policy', 'Immutable audit history', 'Global execution shutdown']
  return <section className="data-panel admin-restricted"><span className="eyebrow">RESTRICTED CONTROL PLANE</span><div className="restricted-mark"><LockKeyhole size={20} /></div><h2>Administrator access not verified</h2><p>This route requires a server-verified administrator role. Privileged data and controls stay hidden until authorization is connected.</p><div className="admin-module-list">{modules.map((module) => <div className="service-row" key={module}><ShieldX size={14} /><span>{module}</span><b>Restricted</b></div>)}</div><p className="route-description">This frontend cannot change market prices, user balances or trading outcomes. Audit and execution actions must be enforced and logged by the backend.</p></section>
}

function HelpWorkspace() {
  const items = [
    ['Where does market data come from?', 'No provider is connected in this workspace. Quotes, candles and news remain unavailable until a verified data service is configured.'],
    ['Can this interface submit an order?', 'No. Order controls stay disabled. Execution requires a server-side broker adapter, account authorization and independent risk checks.'],
    ['Are the displayed metrics real?', 'No account metrics or performance results are populated. The interface shows unavailable states rather than estimates.'],
    ['How is automation enabled?', 'Automation is off by default. A UI preference cannot authorize orders; the backend must apply the persisted risk policy and execution gates.'],
  ]
  return <section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">SUPPORT</span><h2>Help &amp; safety</h2></div><CircleHelp size={17} /></div><div className="faq-list">{items.map(([question, answer]) => <details key={question}><summary>{question}<ChevronRight size={14} /></summary><p>{answer}</p></details>)}</div><div className="route-note"><ShieldCheck size={15} /><p>Never share broker credentials or account recovery codes in support messages.</p></div></section>
}

function SignalWorkspace() {
  const [timeframe, setTimeframe] = useState('All timeframes')
  const [strategy, setStrategy] = useState('All strategies')
  const [status, setStatus] = useState('All statuses')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const invalidRange = Boolean(startDate && endDate && endDate < startDate)
  const signalStatuses = ['Analysing', 'Waiting', 'Qualified', 'Rejected', 'Approved', 'Executed', 'Expired', 'Invalidated', 'Closed']
  return <div className="route-stack"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">VALIDATED MODEL OUTPUT</span><h2>XAUUSD signal desk</h2></div><span className="unavailable-pill">Signal source unavailable</span></div><div className="signal-filters"><label>Timeframe<select value={timeframe} onChange={(event) => setTimeframe(event.target.value)}>{['All timeframes', 'M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1'].map((item) => <option key={item}>{item}</option>)}</select></label><label>Strategy<select value={strategy} onChange={(event) => setStrategy(event.target.value)}><option>All strategies</option><option disabled>No strategies connected</option></select></label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option>All statuses</option>{signalStatuses.map((item) => <option key={item}>{item}</option>)}</select></label><label>From<input type="date" aria-label="Signal start date" value={startDate} max={endDate || undefined} onChange={(event) => setStartDate(event.target.value)} /></label><label>To<input type="date" aria-label="Signal end date" value={endDate} min={startDate || undefined} onChange={(event) => setEndDate(event.target.value)} /></label></div>{invalidRange && <p className="form-error" role="alert">End date must be on or after the start date.</p>}<div className="signal-field-list">{['Signal ID', 'Instrument', 'Direction', 'Entry zone', 'Stop loss', 'Take profit 1 / 2 / 3', 'Risk-to-reward', 'Suggested size', 'Validated probability', 'Supporting conditions', 'Created / expires', 'Invalidation conditions', 'Status', 'Model version'].map((field) => <span key={field}>{field}</span>)}</div><ConnectionState title="No validated signals" description={`No signal records are shown for ${timeframe.toLowerCase()}, ${strategy.toLowerCase()} and ${status.toLowerCase()}. No entry, stop, target, probability or model version is fabricated.`} /></section><section className="route-note"><ShieldCheck size={15} /><p>A signal is informational until a server-verified model output, account permission and independent risk-engine approval are present.</p></section></div>
}

function BrokerWorkspace({ setNotice }: RouteWorkspaceProps) {
  const items = [['Provider', 'MetaTrader 5 / Exness-compatible'], ['Trading server', 'Not connected'], ['Account number', 'Unavailable'], ['Account type', 'Unknown · demo/live not verified'], ['Connection status', 'Disconnected'], ['Last heartbeat', 'Unavailable'], ['Terminal status', 'Not connected'], ['Trading permissions', 'Disabled'], ['Account currency', 'Unavailable'], ['Leverage', 'Unavailable'], ['XAUUSD symbol mapping', 'Unverified'], ['Synchronization', 'Not started']]
  return <div className="route-stack"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">BROKER LINK</span><h2>Secure account connection</h2></div><span className="unavailable-pill">Disconnected</span></div><p className="route-description">Connection metadata only. This interface never accepts, stores or exposes broker passwords, API secrets or terminal credentials.</p><div className="broker-details-grid">{items.map(([label, value]) => <div className="detail-row" key={label}><span>{label}</span><b>{value}</b></div>)}</div><button type="button" className="outline-button" onClick={() => setNotice('Secure broker authorization is not configured. No credentials were requested or stored.')}>Configure secure broker adapter</button></section><section className="route-note"><LockKeyhole size={15} /><p>Broker tokens must be stored server-side, scoped to the account owner, rotated, encrypted and excluded from logs. Orders stay locked until the adapter and risk checks are verified.</p></section></div>
}

function AiIntelligenceWorkspace() {
  const fields = ['Market bias', 'Decision', 'Outcome probability', 'Model version', 'Analysis timestamp', 'Data freshness', 'Market regime', 'Trend strength', 'Volatility condition', 'Multi-timeframe alignment', 'Liquidity conditions', 'Fundamental outlook', 'Economic news risk', 'Technical confluence', 'Risk-engine approval']
  return <div className="route-stack"><section className="decision-panel large-decision"><div className="panel-title-row"><div><span className="eyebrow">MODEL OUTPUT · XAUUSD</span><h2>AI intelligence centre</h2></div><span className="unavailable-pill">Insufficient evidence</span></div><div className="decision-state"><span className="decision-icon"><Activity size={18} /></span><div><strong>Analysis unavailable</strong><span>No validated model output is connected. No BUY, SELL, WAIT or confidence score is inferred.</span></div></div><div className="ai-reason-grid">{['Reasons supporting', 'Reasons opposing', 'Conditions that invalidate'].map((label) => <div key={label}><span>{label}</span><p>Unavailable until a versioned model receives verified market inputs.</p></div>)}</div></section><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">EVIDENCE &amp; FRESHNESS</span><h2>Analysis context</h2></div></div><div className="ai-context-grid">{fields.map((field) => <div className="detail-row" key={field}><span>{field}</span><b>{field === 'Decision' ? 'Insufficient evidence' : 'Unavailable'}</b></div>)}</div></section><ChartPanel /></div>
}

function MarketAnalysisWorkspace() {
  return <div className="route-stack"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">EVIDENCE WORKSPACE</span><h2>Multi-factor analysis</h2></div><span className="unavailable-pill">Insufficient evidence</span></div><div className="analysis-evidence-grid">{analysisTopics.map(([title, description]) => <article className="analysis-evidence" key={title}><div><Activity size={14} /><strong>{title}</strong></div><p>{description}</p><span><WifiOff size={12} /> Source not connected</span></article>)}</div><ConnectionState title="Analysis unavailable" description="A verified market feed, economic calendar and versioned analysis service are required before a bias or decision can be presented." /></section></div>
}

function SmartMoneyWorkspace() {
  return <div className="route-stack"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">SMC / ICT STRUCTURE</span><h2>Structure map</h2></div><span className="unavailable-pill">No validated candles</span></div><div className="analysis-evidence-grid">{structureTopics.map(([title, description]) => <article className="analysis-evidence" key={title}><div><ArrowDownUp size={14} /><strong>{title}</strong></div><p>{description}</p><span><WifiOff size={12} /> Detection unavailable</span></article>)}</div><ConnectionState title="No structures detected" description="Structure, liquidity and session levels require verified historical candles. No swing points or liquidity zones are inferred from empty data." /></section></div>
}

export function RouteWorkspace({ page, setNotice }: RouteWorkspaceProps) {
  if (page === 'economic-calendar' || page === 'news') return <CalendarWorkspace page={page} />
  if (page === 'signals') return <SignalWorkspace />
  if (page === 'broker') return <BrokerWorkspace page={page} setNotice={setNotice} />
  if (page === 'ai-intelligence') return <AiIntelligenceWorkspace />
  if (page === 'strategies') return <StrategyWorkspace page={page} setNotice={setNotice} />
  if (page === 'positions' || page === 'orders' || page === 'trade-history') return <RecordsTable page={page} />
  if (page === 'portfolio') return <PortfolioWorkspace />
  if (page === 'performance') return <PerformanceWorkspace />
  if (page === 'journal') return <JournalWorkspace page={page} setNotice={setNotice} />
  if (page === 'settings' || page === 'security') return <SettingsWorkspace page={page} setNotice={setNotice} />
  if (page === 'notifications') return <NotificationWorkspace />
  if (page === 'help') return <HelpWorkspace />
  if (page === 'admin') return <AdminWorkspace />
  if (page === 'market-analysis') return <MarketAnalysisWorkspace />
  if (page === 'smart-money') return <SmartMoneyWorkspace />
  return <section className="data-panel"><ConnectionState title="Workspace data unavailable" description="Connect the relevant verified service to load this view." /></section>
}
