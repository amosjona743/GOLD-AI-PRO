# GOLD AI PRO — backend integration contract

This document is the interface contract for the frontend prototype. **These API routes, authentication services, database tables, market feed, AI provider and broker integrations are not implemented or connected in this preview.** A disconnected state is intentional; the interface does not fabricate market prices, account balances, model confidence or backtest results, and it cannot submit trades.

## Service boundaries

- **Web application:** Next.js App Router. UI state is presentation-only. Use TanStack Query for server state and the typed contracts in `lib/api-contracts.ts` when implementing routes.
- **Identity/session:** server-managed, opaque session in a `Secure`, `HttpOnly`, `SameSite=Lax` cookie, rotated on authentication and revoked on logout. Validate origin/CSRF on mutations. No access token or broker credential in browser storage. Require verified email and step-up MFA for broker changes, risk-policy changes, automation and order mutations. Enforce capabilities and workspace/account ownership on every server operation; a valid session alone does not authorize a target resource.
- **Persistence:** relational, transactional database. Persist users, workspaces, workspace memberships/roles, sessions, MFA factors/recovery-code hashes, broker connections (provider reference and encrypted server-held refresh credential), account snapshots, orders, fills, positions, signals, strategies, versioned risk policies, backtest jobs/results, notifications, and append-only audit events. Scope every user-owned query by the server-derived workspace and account IDs. Never accept owner, role, risk approval, balances, or execution status as authoritative client fields.
- **Market feed:** provider adapter normalizes source ticks/bars to `MarketSnapshot`/`MarketBar`. The browser contract is an authenticated `wss://` connection carrying only validated `snapshot`, `bar`, and `heartbeat` messages. Provider credentials stay on the server. Reject stale, out-of-order, malformed, or wrong-symbol messages; surface source and `asOf` in the UI. A feed without provenance is not eligible for model or execution use.
- **Analysis:** server-side model adapter returns schema-validated, versioned output with source snapshot IDs, generation time, expiry and rationale. A model response is decision support, not authorization. Never generate trading confidence from UI placeholders.
- **Broker:** server-to-server adapter with OAuth/official provider authorization where supported. Do not collect credentials in a browser form, log tokens, or submit a client-calculated order as trusted. Reconcile uncertain broker outcomes before retrying.

## Required endpoint inventory

All routes below are proposed versioned contracts (`/api/v1`). Use the shared envelope `{ data, requestId, asOf }`; errors use `{ error: { code, message, requestId, fields? } }`. Return UTC ISO timestamps, explicit source/provenance, and stable opaque IDs. Add cursor pagination (`limit` bounded to 100, opaque `cursor`) to collections. Use `Cache-Control: no-store` for private account and auth responses.

| Method | Path | Purpose / authorization |
| --- | --- | --- |
| POST | `/api/v1/auth/register` | Create unverified account; rate-limit and verify email before enabling trading. |
| POST | `/api/v1/auth/login` | Verify credentials; rate-limit, generic failure message, rotate secure session. |
| POST | `/api/v1/auth/logout` | Revoke current session and clear cookie. |
| POST | `/api/v1/auth/password/forgot` | Uniform response to prevent account enumeration; rate-limited. |
| POST | `/api/v1/auth/password/reset` | Consume a single-use, expiring reset token; revoke existing sessions. |
| GET | `/api/v1/auth/session` | Minimal current session identity and capabilities. |
| POST | `/api/v1/auth/mfa/challenge` | Step-up MFA challenge; enforce for sensitive actions. |
| POST | `/api/v1/auth/mfa/enroll` | Begin authenticated one-time MFA enrollment; return secret once. |
| POST | `/api/v1/auth/mfa/verify` | Verify TOTP, store recovery-code hashes and audit. |
| DELETE | `/api/v1/auth/mfa` | Recent step-up verification required; revoke sessions and audit. |
| GET | `/api/v1/auth/sessions` | List sessions for the signed-in user only. |
| DELETE | `/api/v1/auth/sessions/{sessionId}` | Verify session ownership, revoke and audit. |
| GET | `/api/v1/users/me` | Current user's profile and workspace membership only. |
| GET | `/api/v1/market/xauusd` | Fresh bid/ask snapshot with provider, source timestamp and receive timestamp. |
| GET | `/api/v1/market/xauusd/candles` | Bounded `timeframe`, `from`, `to`; maximum range and bar-count enforced server-side. |
| GET | `/api/v1/account/summary` | Verified broker-derived account figures, currency and `asOf`. |
| GET | `/api/v1/portfolio/exposure` | Authorized server-derived position exposure and margin. |
| GET | `/api/v1/account/performance` | Calculate results only from reconciled account fills and bounded range. |
| GET | `/api/v1/account/positions` | Authorized, tenant-scoped open positions. |
| GET | `/api/v1/account/orders` | Authorized, tenant-scoped orders. |
| POST | `/api/v1/account/orders` | Create an order only after server-side authorization, idempotency, broker-state and risk checks. |
| POST | `/api/v1/account/orders/{orderId}/cancel` | Verify ownership/status, cancel idempotently and audit. |
| POST | `/api/v1/account/emergency-stop` | Step-up protected server-side kill switch; revoke automation and cancel eligible orders. |
| GET | `/api/v1/account/trades` | Bounded date range, authorized trade history. |
| GET | `/api/v1/market/calendar` | Bounded event range, allowlisted provider, source timestamp and impact provenance. |
| GET | `/api/v1/market/news` | Vetted source, publication time and canonical URL required. |
| GET | `/api/v1/strategies` | Workspace-scoped, versioned strategy definitions. |
| POST | `/api/v1/strategies` | Step-up plus strategy-writer capability; validate rules and audit. |
| POST | `/api/v1/strategies/{strategyId}/versions` | Immutable, authorized, schema-validated strategy version. |
| GET | `/api/v1/analysis/structure` | Source-linked market-structure outputs from verified bars. |
| GET | `/api/v1/analysis/signals` | Versioned, source-linked signals, including expiry and status. |
| POST | `/api/v1/analysis/run` | Run analysis only from a validated, sufficiently fresh market snapshot. |
| GET | `/api/v1/risk/policy` | Read authoritative server risk policy. |
| PATCH | `/api/v1/risk/policy` | Step-up protected, allowlisted risk-policy changes; version and audit. |
| PATCH | `/api/v1/automation` | Step-up protected enable/disable request; server-side gates remain authoritative. |
| GET | `/api/v1/broker/connections` | Provider and connection status only; never return credentials. |
| POST | `/api/v1/broker/connections` | Begin secure provider authorization; credentials remain server-side. |
| DELETE | `/api/v1/broker/connections/{connectionId}` | Verify ownership, revoke credentials and audit disconnect. |
| POST | `/api/v1/backtests` | Queue a bounded backtest over verified historical data and explicit cost assumptions. |
| GET | `/api/v1/backtests/{backtestId}` | Owner-authorized job state/results with data provenance and assumptions. |
| GET | `/api/v1/journal` | Authenticated, account-scoped, cursor-paginated notes. |
| POST | `/api/v1/journal` | Validate bounded note fields and verify any linked trade ownership. |
| PATCH | `/api/v1/journal/{entryId}` | Authorize target and allowlist writable fields. |
| DELETE | `/api/v1/journal/{entryId}` | Authorize, audit and apply data-retention rules. |
| GET | `/api/v1/notifications` | Signed-in user-scoped notification feed. |
| PATCH | `/api/v1/users/me/notification-preferences` | Allowlisted topics and channels for the current account. |
| PATCH | `/api/v1/workspaces/current/preferences` | Workspace-member authorized display preferences only. |
| GET | `/api/v1/audit-log` | Admin-capability-only, tenant-scoped immutable event history. |
| GET | `/api/v1/admin/health` | Admin-only dependency health; never expose secrets or internal infrastructure details. |

## Validation and execution invariants

- Validate JSON shape, content type, max body size, enum values, finite numeric values, string length and date range on the server. Reject unknown writable fields rather than spreading request objects into updates.
- `symbol` is allowlisted to `XAUUSD`; timeframe is the declared `Timeframe` union. For a bar require `low ≤ min(open, close) ≤ max(open, close) ≤ high`, positive finite prices and a valid timestamp. Reject crossed/negative quotes, stale timestamps and implausible spread according to server policy.
- Order `quantity` must be finite, positive, within provider step/min/max, and bounded by aggregate account/workspace limits. Require a valid direction and protective stop; validate stop/target side, tick precision, market status, free margin, quote freshness, spread and risk/reward server-side. Recalculate notional and risk from trusted quote, account and instrument metadata. Apply the strictest of per-trade, daily, weekly, open-position and aggregate caps.
- Persist an authorized order intent and stable idempotency key before calling a broker. Never trust browser redirects or callbacks as proof of execution. Verify provider state against the persisted intent, account, instrument, quantity, side, price constraints and environment before recording a fill or releasing access. Reconcile uncertain outcomes before retry; route callbacks and retries through identical verification and deduplication rules.
- Automation is **off by default**. A client mode toggle is not a permission grant. The backend must independently gate each order on account authorization, non-expired signal, source freshness, model/version allowlist, user policy, server risk calculation, broker state, kill-switch state and idempotency. Fail closed on missing credentials, source, policy or verification.
- Backtests must disclose source, date coverage, timezone, spread, slippage, fees, swaps, execution assumptions, survivorship/bias limitations and completion timestamp. Never present a result as verified if any required source is missing.

## Data model and retention

Suggested relational entities: `users`, `workspaces`, `workspace_memberships`, `sessions`, `mfa_factors`, `broker_connections`, `broker_accounts`, `market_snapshots`, `market_bars`, `signals`, `strategies`, `risk_policy_versions`, `order_intents`, `broker_orders`, `fills`, `positions`, `backtests`, `backtest_results`, `notifications`, and append-only `audit_events`. Use foreign keys, unique provider IDs, database constraints for nonnegative amounts and valid states, transactional writes for order intent/state transitions, and indexes on tenant IDs, account IDs, status and time. Encrypt provider secrets with a managed key; never store plaintext credentials. Define retention and deletion policies for profile data, sessions, audit records and provider payloads before deployment.

## Environment and deployment

The app starts with no environment variables and no connected production services. Optional public connection settings are `NEXT_PUBLIC_MARKET_API_ENABLED=true` to enable the documented candle-history request and `NEXT_PUBLIC_MARKET_FEED_URL=wss://…` for a credential-free authenticated market socket. The API and socket must be implemented before enabling either flag; they are not connected in this workspace. These public values must never contain credentials. When adding the backend, document only the variables actually used. Likely server-only configuration includes `DATABASE_URL`, `BETTER_AUTH_SECRET`, an email-delivery credential, broker-provider credentials, model-provider selection and server-side market-feed credentials. Do not create `NEXT_PUBLIC_*` variables for secrets. Generate a unique high-entropy auth secret per environment; never use a fallback or commit local env files. Configure preview and production origins explicitly in auth, cookies, CSRF/CORS policy, and provider callback allowlists. Deploy database migrations with review and backups; add health checks, structured redacted logs, alerting, rate limits and audited operator access. Exercise unauthorized and authorized flows in isolated paper/sandbox accounts before any real broker access.

## Frontend limitations

All account data, signals, live quotes, history and performance intentionally render as unavailable. Order buttons remain disabled. The trade page provides an explicitly local, unsent position-size preflight using user-entered values; it does not verify account equity, contract specifications, quotes, policy, fees, or order execution. Authentication form submissions are intercepted and tell the user the auth backend is not connected; no credentials are sent. The automation switch and chart overlay choices are session-local UI preferences, not saved server policy or rendered market indicators. Connect a verified data source and implement the contracts before representing these surfaces as live.

The backend implementation should include automated tests for both denied and legitimate access on every protected route, tenant/account ownership boundaries, admin-only actions, MFA step-up, CSRF/origin checks, request allowlists and ranges, concurrent duplicate idempotency keys, broker retries and uncertain outcomes, stale-feed rejection, and secret/log redaction. Server-side authorization and order-safety tests are release gates; this frontend-only workspace does not claim those tests have passed.
