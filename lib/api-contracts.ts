export type ApiEnvelope<T> = { data: T; requestId: string; asOf: string }
export type ApiError = { error: { code: string; message: string; requestId: string; fields?: Record<string, string> } }
export type Direction = 'long' | 'short'
export type TradeMode = 'manual' | 'semi_auto' | 'auto'
export type Timeframe = 'M1' | 'M5' | 'M15' | 'M30' | 'H1' | 'H4' | 'D1' | 'W1'
export type MarketBar = { time: number; open: number; high: number; low: number; close: number; volume?: number }
export type MarketSnapshot = { symbol: 'XAUUSD'; bid: number; ask: number; spread: number; asOf: string; source: string }
export type MarketAnnotation = { type: 'entry' | 'stop-loss' | 'take-profit' | 'structure' | 'liquidity' | 'support' | 'resistance' | 'swing'; price: number; label: string }
export type MarketBarsResponse = ApiEnvelope<MarketBar[]> & { source: string }
export type MarketAnnotationsResponse = ApiEnvelope<MarketAnnotation[]> & { source: string }
export type ClosePositionRequest = { idempotencyKey: string; quantity?: number }
export type UpdatePositionProtectionRequest = { stopLoss?: number; takeProfit?: number }
export type BacktestMetrics = { netReturn: number; maxDrawdown: number; profitFactor: number; winRate: number; expectancy: number; totalTrades: number; averageHoldingMinutes: number }
export type AccountSummary = { currency: string; balance: number; equity: number; freeMargin: number; usedMargin: number; marginLevel: number | null; asOf: string }
export type Position = { id: string; symbol: 'XAUUSD'; direction: Direction; quantity: number; entryPrice: number; stopLoss: number | null; takeProfit: number | null; openedAt: string; status: 'open' | 'closed' }
export type OrderRequest = { idempotencyKey: string; symbol: 'XAUUSD'; direction: Direction; quantity: number; stopLoss: number; takeProfit: number; signalId?: string }
export type RiskPolicy = { maxRiskPerTradeBps: number; maxDailyLossBps: number; maxOpenPositions: number; maxTradesPerDay: number; autoExecutionEnabled: boolean }
export type Signal = { id: string; symbol: 'XAUUSD'; direction: Direction | 'neutral'; confidence: number | null; rationale: string[]; modelVersion: string; generatedAt: string; expiresAt: string; status: 'pending' | 'approved' | 'rejected' | 'expired' }
export type FeedMessage = { type: 'snapshot'; data: MarketSnapshot } | { type: 'bar'; symbol: 'XAUUSD'; timeframe: Timeframe; source: string; data: MarketBar; asOf: string } | { type: 'heartbeat'; asOf: string }
export type RegisterInput = { email: string; password: string; acceptedTerms: true }
export type LoginInput = { email: string; password: string; mfaCode?: string }
export type BrokerConnection = { id: string; provider: string; status: 'pending' | 'connected' | 'expired' | 'revoked'; accountLabel: string | null; linkedAt: string | null }
export type StrategyDefinition = { id: string; name: string; version: number; enabled: boolean; supportedTimeframes: Timeframe[]; riskPolicyVersion: number }
export type BacktestRequest = { strategyId: string; startDate: string; endDate: string; initialCapital: number; riskPercent: number; timeframe: Timeframe; spread: number; commission: number; slippage: number; swap: number }
export type BacktestResult = { id: string; status: 'queued' | 'running' | 'complete' | 'failed'; source: string | null; assumptions: Record<string, string | number>; metrics: Record<string, number> | null; completedAt: string | null }
export type CalendarEvent = { id: string; title: string; currency: string; impact: 'low' | 'medium' | 'high'; scheduledAt: string; source: string; asOf: string }
export type MarketNewsItem = { id: string; headline: string; source: string; publishedAt: string; canonicalUrl: string }
export type JournalEntry = { id: string; tradeId: string | null; notes: string; tags: string[]; createdAt: string; updatedAt: string }
export type Notification = { id: string; category: 'security' | 'trading' | 'system'; title: string; body: string; createdAt: string; readAt: string | null }

export const apiContracts = {
  register: { method: 'POST', path: '/api/v1/auth/register', auth: 'Public; rate-limited; verify email before enabling trading' },
  login: { method: 'POST', path: '/api/v1/auth/login', auth: 'Public; rate-limited; generic errors; secure session cookie' },
  logout: { method: 'POST', path: '/api/v1/auth/logout', auth: 'Authenticated; revoke current session' },
  forgotPassword: { method: 'POST', path: '/api/v1/auth/password/forgot', auth: 'Public; rate-limited; uniform response to prevent account enumeration' },
  resetPassword: { method: 'POST', path: '/api/v1/auth/password/reset', auth: 'One-time expiring token; revoke existing sessions after reset' },
  session: { method: 'GET', path: '/api/v1/auth/session', auth: 'Authenticated; return minimum session identity and capabilities' },
  mfa: { method: 'POST', path: '/api/v1/auth/mfa/challenge', auth: 'Authenticated step-up; require MFA for sensitive account changes' },
  mfaEnroll: { method: 'POST', path: '/api/v1/auth/mfa/enroll', auth: 'Authenticated step-up; return short-lived one-time enrollment secret only once' },
  mfaVerify: { method: 'POST', path: '/api/v1/auth/mfa/verify', auth: 'Authenticated; verify TOTP, store recovery-code hashes, never store plaintext codes' },
  mfaDisable: { method: 'DELETE', path: '/api/v1/auth/mfa', auth: 'Recent step-up verification; revoke sessions and audit' },
  sessions: { method: 'GET', path: '/api/v1/auth/sessions', auth: 'Authenticated; return current account sessions only' },
  revokeSession: { method: 'DELETE', path: '/api/v1/auth/sessions/{sessionId}', auth: 'Verify session ownership; revoke target session and audit' },
  profile: { method: 'GET', path: '/api/v1/users/me', auth: 'Authenticated; account-scoped' },
  marketSnapshot: { method: 'GET', path: '/api/v1/market/xauusd', auth: 'Authenticated workspace; source and timestamp required' },
  candles: { method: 'GET', path: '/api/v1/market/xauusd/candles?timeframe={timeframe}&from={iso}&to={iso}', auth: 'Authenticated workspace; bounded range and supported timeframe required' },
  marketAnnotations: { method: 'GET', path: '/api/v1/market/xauusd/annotations?timeframe={timeframe}', auth: 'Authenticated workspace; source-linked, timestamped price levels from verified analysis' },
  accountSummary: { method: 'GET', path: '/api/v1/account/summary', auth: 'Server-side account authorization; tenant-scoped' },
  portfolioExposure: { method: 'GET', path: '/api/v1/portfolio/exposure', auth: 'Authorized linked accounts; server-derived exposure and margin' },
  performance: { method: 'GET', path: '/api/v1/account/performance?range={range}', auth: 'Authorized reconciled fills; bounded range; calculate from server data' },
  positions: { method: 'GET', path: '/api/v1/account/positions', auth: 'Server-side account authorization; tenant-scoped pagination' },
  closePosition: { method: 'POST', path: '/api/v1/account/positions/{positionId}/close', auth: 'Verify account and position ownership; validate full/partial quantity; require idempotency and audit' },
  updatePositionProtection: { method: 'PATCH', path: '/api/v1/account/positions/{positionId}/protection', auth: 'Verify account ownership; validate stop/target against fresh broker quote and instrument rules; audit' },
  orders: { method: 'GET', path: '/api/v1/account/orders', auth: 'Server-side account authorization; tenant-scoped pagination' },
  createOrder: { method: 'POST', path: '/api/v1/account/orders', auth: 'Step-up session, account ownership, CSRF/origin, idempotency, current risk policy and broker state required' },
  cancelOrder: { method: 'POST', path: '/api/v1/account/orders/{orderId}/cancel', auth: 'Authorize target order ownership; idempotent and audited' },
  emergencyStop: { method: 'POST', path: '/api/v1/account/emergency-stop', auth: 'Step-up authorization; immediate server-side kill switch; audited' },
  calendar: { method: 'GET', path: '/api/v1/market/calendar?from={iso}&to={iso}', auth: 'Authenticated; allowlisted provider; source timestamp and impact provenance required' },
  news: { method: 'GET', path: '/api/v1/market/news?from={iso}&to={iso}', auth: 'Authenticated; vetted source, publication time and canonical URL required' },
  strategies: { method: 'GET', path: '/api/v1/strategies', auth: 'Workspace membership; versioned, tenant-scoped definitions' },
  createStrategy: { method: 'POST', path: '/api/v1/strategies', auth: 'Step-up and strategy-writer capability; allowlisted rules, version and audit' },
  strategyVersion: { method: 'POST', path: '/api/v1/strategies/{strategyId}/versions', auth: 'Authorize target; immutable version, schema validation and audit' },
  signals: { method: 'GET', path: '/api/v1/analysis/signals?symbol=XAUUSD', auth: 'Authenticated; include model version, inputs, provenance, expiry and correlation ID' },
  structureAnalysis: { method: 'GET', path: '/api/v1/analysis/structure?symbol=XAUUSD&timeframe={timeframe}', auth: 'Authenticated; source-linked structure derived from verified candles' },
  runAnalysis: { method: 'POST', path: '/api/v1/analysis/run', auth: 'Authenticated; server-side provider credentials and validated market snapshot required' },
  riskPolicy: { method: 'GET', path: '/api/v1/risk/policy', auth: 'Authenticated; server is authoritative' },
  updateRiskPolicy: { method: 'PATCH', path: '/api/v1/risk/policy', auth: 'Step-up authorization; bounded fields; audit log; never trust client-side policy' },
  automation: { method: 'PATCH', path: '/api/v1/automation', auth: 'Step-up authorization; persist audited change; default disabled; server risk gates mandatory' },
  brokerConnections: { method: 'GET', path: '/api/v1/broker/connections', auth: 'Authenticated; return provider/status metadata, never credentials' },
  brokerConnect: { method: 'POST', path: '/api/v1/broker/connections', auth: 'Server-mediated provider authorization; never send broker credentials from browser' },
  brokerDisconnect: { method: 'DELETE', path: '/api/v1/broker/connections/{connectionId}', auth: 'Authorize account ownership; revoke provider tokens; audit' },
  backtest: { method: 'POST', path: '/api/v1/backtests', auth: 'Authenticated; bounded dates, verified historical data, server-enforced resource limits' },
  backtestResult: { method: 'GET', path: '/api/v1/backtests/{backtestId}', auth: 'Authorize owner; label data source, assumptions and completed timestamp' },
  history: { method: 'GET', path: '/api/v1/account/trades?from={iso}&to={iso}', auth: 'Server-side account authorization; bounded date range and pagination' },
  journal: { method: 'GET', path: '/api/v1/journal?from={iso}&to={iso}', auth: 'Authenticated; tenant/account-scoped; cursor pagination' },
  createJournalEntry: { method: 'POST', path: '/api/v1/journal', auth: 'Authenticated; allowlisted fields, bounded text, linked trade ownership verified' },
  updateJournalEntry: { method: 'PATCH', path: '/api/v1/journal/{entryId}', auth: 'Authorize target entry; operation-specific writable-field allowlist' },
  deleteJournalEntry: { method: 'DELETE', path: '/api/v1/journal/{entryId}', auth: 'Authorize target entry; audit deletion and apply retention policy' },
  notifications: { method: 'GET', path: '/api/v1/notifications?cursor={cursor}', auth: 'Authenticated; user-scoped cursor pagination' },
  updateNotificationPreferences: { method: 'PATCH', path: '/api/v1/users/me/notification-preferences', auth: 'Authenticated; allowlisted channels/topics; validate ownership' },
  workspacePreferences: { method: 'PATCH', path: '/api/v1/workspaces/current/preferences', auth: 'Workspace-member authorization; allowlisted display preferences only' },
  auditLog: { method: 'GET', path: '/api/v1/audit-log', auth: 'Admin capability; tenant-scoped, immutable, paginated' },
  adminHealth: { method: 'GET', path: '/api/v1/admin/health', auth: 'Admin capability; avoid leaking secrets or infrastructure identifiers' },
} as const
