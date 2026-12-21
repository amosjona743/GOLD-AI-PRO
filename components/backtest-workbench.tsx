'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Play, ShieldAlert } from 'lucide-react'

const backtestSchema = z.object({
  startDate: z.string().refine((value) => !Number.isNaN(Date.parse(value)), 'Choose a valid start date.'),
  endDate: z.string().refine((value) => !Number.isNaN(Date.parse(value)), 'Choose a valid end date.'),
  initialCapital: z.number().finite().positive('Enter a positive starting capital.'),
  riskPercent: z.number().finite().positive('Risk must be greater than zero.').max(5, 'Risk is limited to 5% per trade.'),
  timeframe: z.enum(['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1']),
  spread: z.number().finite().nonnegative('Spread cannot be negative.'),
  commission: z.number().finite().nonnegative('Commission cannot be negative.'),
  slippage: z.number().finite().nonnegative('Slippage cannot be negative.'),
  swap: z.number().finite(),
}).superRefine((values, context) => {
  if (Date.parse(values.endDate) <= Date.parse(values.startDate)) {
    context.addIssue({ code: 'custom', path: ['endDate'], message: 'End date must be after start date.' })
  }
})

type BacktestInput = z.infer<typeof backtestSchema>

export function BacktestWorkbench({ setNotice }: { setNotice: (value: string) => void }) {
  const [validation, setValidation] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<BacktestInput>({
    resolver: zodResolver(backtestSchema),
    defaultValues: { timeframe: 'H1' },
  })

  const onSubmit = handleSubmit(() => {
    setValidation('Configuration is valid. No backtest was run because the strategy and verified historical-data service are not connected.')
    setNotice('Backtest configuration validated locally. No data was sent and no result was generated.')
  })

  return <div className="backtest-layout"><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">RESEARCH WORKBENCH</span><h2>Test configuration</h2></div><span className="unavailable-pill">Historical data unavailable</span></div><form className="backtest-form" onSubmit={onSubmit} noValidate><label>Strategy<select aria-label="Strategy" disabled><option>No strategy connected</option></select><small>Connect strategy storage to choose a versioned strategy.</small></label><label>Timeframe<select {...register('timeframe')} aria-invalid={Boolean(errors.timeframe)}>{['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1'].map((frame) => <option key={frame}>{frame}</option>)}</select></label><label>Historical start<input type="date" aria-invalid={Boolean(errors.startDate)} {...register('startDate')} />{errors.startDate && <small className="form-error">{errors.startDate.message}</small>}</label><label>Historical end<input type="date" aria-invalid={Boolean(errors.endDate)} {...register('endDate')} />{errors.endDate && <small className="form-error">{errors.endDate.message}</small>}</label><label>Initial capital<input type="number" min="0" step="any" inputMode="decimal" aria-invalid={Boolean(errors.initialCapital)} {...register('initialCapital', { valueAsNumber: true })} />{errors.initialCapital && <small className="form-error">{errors.initialCapital.message}</small>}</label><label>Risk per trade (%)<input type="number" min="0" max="5" step="0.1" inputMode="decimal" aria-invalid={Boolean(errors.riskPercent)} {...register('riskPercent', { valueAsNumber: true })} />{errors.riskPercent && <small className="form-error">{errors.riskPercent.message}</small>}</label><label>Spread assumption<input type="number" min="0" step="any" inputMode="decimal" aria-invalid={Boolean(errors.spread)} {...register('spread', { valueAsNumber: true })} />{errors.spread && <small className="form-error">{errors.spread.message}</small>}</label><label>Commission per lot<input type="number" min="0" step="any" inputMode="decimal" aria-invalid={Boolean(errors.commission)} {...register('commission', { valueAsNumber: true })} />{errors.commission && <small className="form-error">{errors.commission.message}</small>}</label><label>Slippage assumption<input type="number" min="0" step="any" inputMode="decimal" aria-invalid={Boolean(errors.slippage)} {...register('slippage', { valueAsNumber: true })} />{errors.slippage && <small className="form-error">{errors.slippage.message}</small>}</label><label>Swap cost per lot<input type="number" step="any" inputMode="decimal" aria-invalid={Boolean(errors.swap)} {...register('swap', { valueAsNumber: true })} />{errors.swap && <small className="form-error">{errors.swap.message}</small>}</label><div className="backtest-submit"><button type="submit" className="outline-button" disabled={isSubmitting}><Play size={14} /> Validate configuration</button><span><ShieldAlert size={14} /> Validation only; does not start or simulate a test.</span></div>{validation && <p className="inline-notice backtest-validation" role="status">{validation}</p>}</form></section><section className="data-panel"><div className="panel-heading"><div><span className="eyebrow">RESULTS</span><h2>Backtest metrics</h2></div></div><div className="route-metric-grid">{['Total return', 'Net profit', 'Win rate', 'Profit factor', 'Expectancy', 'Sharpe ratio', 'Sortino ratio', 'Maximum drawdown', 'Recovery factor', 'Avg holding time', 'Consecutive losses', 'Total trades'].map((metric) => <div className="route-metric" key={metric}><span>{metric}</span><strong>—</strong><small>No backtest run</small></div>)}</div><div className="backtest-curves"><strong>Equity · balance · drawdown</strong><span>No chart until a verified historical result is returned.</span></div><div className="backtest-split-labels"><span>In-sample</span><span>Validation</span><span>Out-of-sample</span></div></section></div>
}
