'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const orderTicketSchema = z.object({
  direction: z.enum(['long', 'short']),
  equityUsd: z.number({ error: 'Enter a valid number.' }).positive({ error: 'Enter a value above zero.' }).max(1_000_000_000, { error: 'Equity is above the supported input limit.' }),
  riskPercent: z.number({ error: 'Enter a valid number.' }).positive({ error: 'Enter a value above zero.' }).min(0.01, { error: 'Risk allowance must be at least 0.01%.' }).max(5, { error: 'Risk allowance cannot exceed 5%.' }),
  entryPrice: z.number({ error: 'Enter a valid number.' }).positive({ error: 'Enter a value above zero.' }).max(1_000_000, { error: 'Use a value no greater than 1,000,000.' }),
  stopLoss: z.number({ error: 'Enter a valid number.' }).positive({ error: 'Enter a value above zero.' }).max(1_000_000, { error: 'Use a value no greater than 1,000,000.' }),
  takeProfit: z.number({ error: 'Enter a valid number.' }).positive({ error: 'Enter a value above zero.' }).max(1_000_000, { error: 'Use a value no greater than 1,000,000.' }),
  usdPerPriceUnitPerLot: z.number({ error: 'Enter a valid number.' }).positive({ error: 'Enter a value above zero.' }).min(0.000001).max(1_000_000, { error: 'Use a value no greater than 1,000,000.' }),
  lotStep: z.number({ error: 'Enter a valid number.' }).positive({ error: 'Enter a value above zero.' }).min(0.00000001).max(100),
}).superRefine((values, context) => {
  const correctOrder = values.direction === 'long'
    ? values.stopLoss < values.entryPrice && values.takeProfit > values.entryPrice
    : values.stopLoss > values.entryPrice && values.takeProfit < values.entryPrice

  if (!correctOrder) {
    context.addIssue({ code: 'custom', path: ['stopLoss'], message: 'For this direction, set the stop and target on the correct sides of entry.' })
  }

  const riskDistance = Math.abs(values.entryPrice - values.stopLoss)
  if (riskDistance < 0.000001) {
    context.addIssue({ code: 'custom', path: ['stopLoss'], message: 'Entry and stop must be meaningfully different.' })
  }

  const rewardDistance = Math.abs(values.takeProfit - values.entryPrice)
  if (riskDistance > 0 && rewardDistance / riskDistance > 100) {
    context.addIssue({ code: 'custom', path: ['takeProfit'], message: 'The target is outside the supported preview range.' })
  }
})

type OrderTicketValues = z.infer<typeof orderTicketSchema>
type LocalPreview = { estimatedLots: number; estimatedRiskUsd: number; rewardRisk: number }

const fields: { name: Exclude<keyof OrderTicketValues, 'direction'>; label: string; hint: string; step: string; min: string; max: string }[] = [
  { name: 'equityUsd', label: 'Account equity', hint: 'USD, verified manually', step: '0.01', min: '0.01', max: '1000000000' },
  { name: 'riskPercent', label: 'Risk allowance', hint: 'Percent of entered equity · max 5%', step: '0.01', min: '0.01', max: '5' },
  { name: 'entryPrice', label: 'Entry price', hint: 'User-entered · not a live quote', step: '0.01', min: '0.01', max: '1000000' },
  { name: 'stopLoss', label: 'Stop loss', hint: 'Required for preflight', step: '0.01', min: '0.01', max: '1000000' },
  { name: 'takeProfit', label: 'Take profit', hint: 'Required for preflight', step: '0.01', min: '0.01', max: '1000000' },
  { name: 'usdPerPriceUnitPerLot', label: 'USD per $1 move / lot', hint: 'Verify against broker contract specs', step: '0.01', min: '0.000001', max: '1000000' },
  { name: 'lotStep', label: 'Broker lot step', hint: 'Verify against broker rules', step: '0.00000001', min: '0.00000001', max: '100' },
]

export function OrderTicket({ onNotice }: { onNotice: (message: string) => void }) {
  const [preview, setPreview] = useState<LocalPreview | null>(null)
  const { register, setValue, watch, handleSubmit, formState: { errors, isSubmitting } } = useForm<OrderTicketValues>({
    resolver: zodResolver(orderTicketSchema),
    mode: 'onSubmit',
    defaultValues: { direction: 'long' },
  })
  const direction = watch('direction')

  const calculatePreview = handleSubmit((values) => {
    const riskBudget = values.equityUsd * (values.riskPercent / 100)
    const stopDistance = Math.abs(values.entryPrice - values.stopLoss)
    const rawLots = riskBudget / (stopDistance * values.usdPerPriceUnitPerLot)
    const estimatedLots = Math.floor(rawLots / values.lotStep) * values.lotStep

    if (!Number.isFinite(estimatedLots) || estimatedLots <= 0) {
      setPreview(null)
      onNotice('The entered risk budget is below one broker lot step. Nothing was sent or saved.')
      return
    }

    const estimatedRiskUsd = estimatedLots * stopDistance * values.usdPerPriceUnitPerLot
    setPreview({ estimatedLots, estimatedRiskUsd, rewardRisk: Math.abs(values.takeProfit - values.entryPrice) / stopDistance })
    onNotice('Local preflight only. The values were not transmitted, stored, or submitted as an order.')
  })

  return <section className="order-ticket-panel" aria-labelledby="order-ticket-title">
    <div className="panel-title-row"><div><span className="eyebrow">MANUAL · LOCAL ONLY</span><h2 id="order-ticket-title">Order preflight</h2></div><span className="unavailable-pill">Not executable</span></div>
    <div className="order-ticket-warning" role="note">Enter your own verified values. This estimate has no live quote, broker contract check, fees, or execution connection.</div>
    <form className="order-ticket-form" noValidate onSubmit={calculatePreview}>
      <FieldSet className="direction-fieldset">
        <FieldLegend variant="label">Direction</FieldLegend>
        <ToggleGroup value={[direction]} aria-label="Trade direction" variant="outline" spacing={2} className="direction-toggle-group" onValueChange={(values) => {
          const value = values.find((item) => item !== direction) ?? values[0]
          if (value === 'long' || value === 'short') {
            setValue('direction', value, { shouldValidate: true, shouldDirty: true })
            setPreview(null)
          }
        }}>
          <ToggleGroupItem value="long" className="direction-option">Buy / Long</ToggleGroupItem>
          <ToggleGroupItem value="short" className="direction-option">Sell / Short</ToggleGroupItem>
        </ToggleGroup>
      </FieldSet>
      <FieldGroup className="order-ticket-grid">
        {fields.map((field) => {
          const error = errors[field.name]
          const hintId = `ticket-${field.name}-hint`
          const errorId = `ticket-${field.name}-error`
          return <Field key={field.name} className="order-ticket-field" data-invalid={Boolean(error)}>
            <FieldLabel htmlFor={`ticket-${field.name}`}>{field.label}</FieldLabel>
            <Input id={`ticket-${field.name}`} type="number" inputMode="decimal" step={field.step} min={field.min} max={field.max} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : hintId} {...register(field.name, { valueAsNumber: true })} />
            {error ? <FieldError id={errorId}>{error.message}</FieldError> : <FieldDescription id={hintId}>{field.hint}</FieldDescription>}
          </Field>
        })}
      </FieldGroup>
      <button type="submit" className="outline-button" disabled={isSubmitting}>Validate local preflight</button>
      {preview && <div className="order-preview-result" role="status"><strong>Unsent estimate</strong><div><span>Calculated size</span><b>{preview.estimatedLots.toFixed(4)} lots</b></div><div><span>Estimated risk</span><b>${preview.estimatedRiskUsd.toFixed(2)}</b></div><div><span>Reward / risk</span><b>{preview.rewardRisk.toFixed(2)} : 1</b></div><small>Not a recommendation or executable order. Confirm all values and risk policies with your broker.</small></div>}
      <button type="button" className="trade-action buy-action" disabled title="A verified backend, authorized broker, and server-side risk policy are required.">Submit order · locked</button>
    </form>
  </section>
}
