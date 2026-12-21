'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { LockKeyhole, ShieldAlert } from 'lucide-react'

const sessions = ['Asia', 'London', 'New York'] as const
const policySchema = z.object({
  maxTradesPerDay: z.number().int().min(1).max(100),
  riskPerTrade: z.number().positive().max(5),
  maxDailyLoss: z.number().positive().max(100),
  maxWeeklyLoss: z.number().positive().max(100),
  maxOpenPositions: z.number().int().min(1).max(50),
  minimumRiskReward: z.number().positive().max(20),
  maximumSpread: z.number().min(0).max(1000),
  maximumSlippage: z.number().min(0).max(1000),
  newsBlackoutMinutes: z.number().int().min(0).max(1440),
  cooldownMinutes: z.number().int().min(0).max(1440),
  maximumDrawdown: z.number().positive().max(100),
  sessions: z.array(z.enum(sessions)).min(1, 'Choose at least one allowed session.'),
}).superRefine((value, context) => {
  if (value.maxWeeklyLoss < value.maxDailyLoss) context.addIssue({ code: 'custom', path: ['maxWeeklyLoss'], message: 'Weekly loss limit must be at least the daily limit.' })
})

type PolicyInput = z.infer<typeof policySchema>
const policyFields: { name: keyof Omit<PolicyInput, 'sessions'>; label: string; unit: string; min: number; max: number; step: number }[] = [
  { name: 'maxTradesPerDay', label: 'Maximum trades per day', unit: 'trades', min: 1, max: 100, step: 1 },
  { name: 'riskPerTrade', label: 'Risk per trade', unit: '% equity', min: 0.01, max: 5, step: 0.01 },
  { name: 'maxDailyLoss', label: 'Maximum daily loss', unit: '% equity', min: 0.01, max: 100, step: 0.01 },
  { name: 'maxWeeklyLoss', label: 'Maximum weekly loss', unit: '% equity', min: 0.01, max: 100, step: 0.01 },
  { name: 'maxOpenPositions', label: 'Maximum open positions', unit: 'positions', min: 1, max: 50, step: 1 },
  { name: 'minimumRiskReward', label: 'Minimum risk/reward', unit: 'ratio', min: 0.1, max: 20, step: 0.1 },
  { name: 'maximumSpread', label: 'Maximum spread', unit: 'points', min: 0, max: 1000, step: 0.1 },
  { name: 'maximumSlippage', label: 'Maximum slippage', unit: 'points', min: 0, max: 1000, step: 0.1 },
  { name: 'newsBlackoutMinutes', label: 'News blackout', unit: 'minutes', min: 0, max: 1440, step: 1 },
  { name: 'cooldownMinutes', label: 'Trading cooldown', unit: 'minutes', min: 0, max: 1440, step: 1 },
  { name: 'maximumDrawdown', label: 'Maximum drawdown', unit: '% equity', min: 0.01, max: 100, step: 0.01 },
]

const sizingSchema = z.object({
  equityUsd: z.number().positive().finite(),
  riskPercent: z.number().positive().max(5),
  entryPrice: z.number().positive().finite(),
  stopPrice: z.number().positive().finite(),
  usdPerDollarMovePerLot: z.number().positive().finite(),
  lotStep: z.number().positive().max(100),
}).superRefine((value, context) => {
  if (value.entryPrice === value.stopPrice) context.addIssue({ code: 'custom', path: ['stopPrice'], message: 'Stop price must differ from entry price.' })
})
type SizingInput = z.infer<typeof sizingSchema>
const riskPercentPresets = [0.5, 1, 2] as const

function PositionSizer() {
  const [result, setResult] = useState<{ riskUsd: number; lots: number } | null>(null)
  const [calculationError, setCalculationError] = useState<string | null>(null)
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<SizingInput>({ resolver: zodResolver(sizingSchema) })
  const selectedRiskPercent = watch('riskPercent')
  const applyRiskPreset = (riskPercent: number) => {
    setValue('riskPercent', riskPercent, { shouldDirty: true, shouldValidate: true })
    setResult(null)
    setCalculationError(null)
  }
  const submit = handleSubmit((value) => {
    setResult(null)
    setCalculationError(null)
    const riskUsd = value.equityUsd * (value.riskPercent / 100)
    const denominator = Math.abs(value.entryPrice - value.stopPrice) * value.usdPerDollarMovePerLot
    if (!Number.isFinite(riskUsd) || riskUsd <= 0 || !Number.isFinite(denominator) || denominator <= 0) {
      setCalculationError('These inputs exceed the calculator’s supported numeric range. Adjust the values and try again.')
      return
    }
    const rawLots = riskUsd / denominator
    const stepCount = rawLots / value.lotStep
    const lots = Math.floor(stepCount) * value.lotStep
    if (!Number.isFinite(rawLots) || rawLots < 0 || !Number.isFinite(stepCount) || !Number.isFinite(lots)) {
      setCalculationError('The calculated position size is outside the supported numeric range. Adjust the values and try again.')
      return
    }
    setResult({ riskUsd, lots })
  })
  const fields: { name: keyof SizingInput; label: string; step: string }[] = [
    { name: 'equityUsd', label: 'Account equity (USD)', step: 'any' },
    { name: 'riskPercent', label: 'Risk per trade (%)', step: '0.01' },
    { name: 'entryPrice', label: 'Entry price', step: 'any' },
    { name: 'stopPrice', label: 'Stop-loss price', step: 'any' },
    { name: 'usdPerDollarMovePerLot', label: 'USD value per $1 move / lot', step: 'any' },
    { name: 'lotStep', label: 'Broker lot step', step: 'any' },
  ]
  return <section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">POSITION SIZING</span><h2>Risk calculator</h2></div><span className="unavailable-pill">User inputs only</span></div><form className="backtest-form sizing-form" noValidate onSubmit={submit}><div className="sizing-presets" role="group" aria-label="Risk percentage presets"><span>Risk % examples</span>{riskPercentPresets.map((riskPercent) => <button className="outline-button" type="button" key={riskPercent} aria-pressed={selectedRiskPercent === riskPercent} onClick={() => applyRiskPreset(riskPercent)}>{riskPercent}% risk</button>)}<p>Examples only. Presets change risk per trade; fill other values using your account and broker details.</p></div>{fields.map((field) => <label key={field.name}>{field.label}<input type="number" min="0" step={field.step} inputMode="decimal" aria-invalid={Boolean(errors[field.name])} {...register(field.name, { valueAsNumber: true })} />{errors[field.name]?.message && <small className="form-error">{errors[field.name]?.message}</small>}</label>)}<button className="outline-button" type="submit">Calculate illustrative size</button></form>{calculationError && <p className="form-error" role="alert">{calculationError}</p>}{result && <div className="sizing-result" role="status"><div><span>Risk budget</span><strong className="font-mono">${result.riskUsd.toFixed(2)}</strong></div><div><span>Rounded-down size</span><strong className="font-mono">{result.lots.toFixed(4)} lots</strong></div><p>This is a local calculation using unverified inputs. It excludes costs, currency conversion and broker constraints; it cannot submit an order.</p></div>}<p className="route-description">Position size is rounded down to the user-supplied broker lot step. Verify the contract specification and account currency with the broker.</p></section>
}

export function PolicyWorkspace({ page, setNotice }: { page: 'automation' | 'risk-management'; setNotice: (value: string) => void }) {
  const [enabled, setEnabled] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<PolicyInput>({ resolver: zodResolver(policySchema), defaultValues: { sessions: [] } })
  const submit = handleSubmit(() => setNotice('Risk policy validated locally. It was not saved or enforced because the server policy service is not connected.'))
  const isRisk = page === 'risk-management'
  return <div className="route-stack"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">{isRisk ? 'RISK POLICY' : 'EXECUTION POLICY'}</span><h2>{isRisk ? 'Account protection limits' : 'Automation controls'}</h2></div><span className="unavailable-pill"><LockKeyhole size={12} /> Backend enforcement unavailable</span></div><div className="automation-lock"><div className="decision-icon"><ShieldAlert size={18} /></div><div><strong>{enabled ? 'Automation preference on · execution still locked' : 'Manual mode · automation off by default'}</strong><p>This switch changes only this page session. No trade can be sent; the backend, broker authorization and risk engine are not connected.</p></div><button type="button" className={enabled ? 'switch-toggle on' : 'switch-toggle'} role="switch" aria-checked={enabled} aria-label="Enable automation preference" onClick={() => { setEnabled(!enabled); setNotice('This is a temporary UI preference only. Automation remains locked and no orders can be submitted.') }}><span /></button></div><div className="policy-warning"><LockKeyhole size={14} /><span>Live automatic trading is unavailable until account permissions and server-side validation are independently verified.</span></div><form className="policy-form" noValidate onSubmit={submit}><div className="policy-field-grid">{policyFields.map((field) => <label key={field.name}>{field.label}<div className="policy-input"><input type="number" min={field.min} max={field.max} step={field.step} inputMode="decimal" aria-invalid={Boolean(errors[field.name])} {...register(field.name, { valueAsNumber: true })} /><span>{field.unit}</span></div>{errors[field.name]?.message && <small className="form-error">{errors[field.name]?.message}</small>}</label>)}</div><fieldset className="session-fieldset"><legend>Allowed trading sessions</legend><div>{sessions.map((session) => <label key={session}><input type="checkbox" value={session} {...register('sessions')} />{session}</label>)}</div>{errors.sessions?.message && <small className="form-error">{errors.sessions.message}</small>}</fieldset><div className="policy-actions"><button className="gold-button" type="submit" disabled={isSubmitting}>Validate policy draft</button><button className="danger-button" type="button" disabled title="Emergency stop requires the connected execution service"><ShieldAlert size={14} /> Emergency stop unavailable</button></div><p className="route-description">Validation is client-side only. A successful draft is not persisted, authorized or applied to an account.</p></form></section>{isRisk && <PositionSizer />}<section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">REJECTED EXECUTION</span><h2>Trade rejections</h2></div><span className="unavailable-pill">Backend event stream unavailable</span></div><div className="route-empty"><strong>No rejection events available</strong><span>Rejected trades and reasons require the authorized execution audit feed.</span></div></section></div>
}
