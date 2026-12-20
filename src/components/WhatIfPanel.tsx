import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { hasOverrides, type Scenario, type WhatIfOverrides } from '../utils/equityCalculator'
import { Badge, Button, Card, CardHeader, NumberField } from './ui'

function Slider({ value, min, max, step, onChange, label }: { value: number; min: number; max: number; step: number; onChange: (n: number) => void; label: string }) {
  const pct = max > min ? ((Math.min(max, Math.max(min, value)) - min) / (max - min)) * 100 : 0
  return (
    <input
      type="range"
      aria-label={label}
      className="range mt-3 w-full"
      min={min}
      max={max}
      step={step}
      value={Math.min(max, Math.max(min, value))}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ ['--pct' as string]: `${pct}%` }}
    />
  )
}

export function WhatIfPanel({
  scenario,
  liveRate,
  onChange,
  onReset,
}: {
  scenario: Scenario
  liveRate: number
  onChange: (patch: Partial<WhatIfOverrides>) => void
  onReset: () => void
}) {
  const { grants, overrides } = scenario
  const sellPrices = grants.map((g) => g.sellPrice).filter((n) => n > 0)
  const baseSell = sellPrices.length ? sellPrices.reduce((a, b) => a + b, 0) / sellPrices.length : 0
  const rates = grants.map((g) => (g.liveRate ? liveRate : g.usdRate))
  const baseRate = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : liveRate

  const sell = overrides.sellPrice ?? baseSell
  const rate = overrides.usdRate ?? baseRate
  const sellMax = Math.max(50, Math.ceil((baseSell * 2.5) / 10) * 10, Math.ceil(sell / 10) * 10)
  const active = hasOverrides(overrides)

  return (
    <Card>
      <CardHeader
        title={
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal size={15} className="text-slate-400" /> What-if
            {active && <Badge tone="warn">Active</Badge>}
          </span>
        }
        subtitle="Move a slider to apply one value to every batch in this scenario"
        actions={
          <Button size="sm" onClick={onReset} disabled={!active}>
            <RotateCcw size={13} /> Reset to original
          </Button>
        }
      />
      <div className="grid gap-6 p-5 sm:grid-cols-2">
        <div>
          <NumberField
            label="Target sell price"
            prefix="$"
            step={1}
            value={Number(sell.toFixed(2))}
            onChange={(n) => onChange({ sellPrice: n })}
            highlight={overrides.sellPrice !== null}
          />
          <Slider label="Target sell price" value={sell} min={0} max={sellMax} step={0.5} onChange={(n) => onChange({ sellPrice: n })} />
          <div className="mt-1 flex justify-between text-[11px] text-slate-400 tabular-nums">
            <span>$0</span>
            <span>{overrides.sellPrice === null ? 'Using each batch’s own price' : `Original avg $${baseSell.toFixed(2)}`}</span>
            <span>${sellMax}</span>
          </div>
        </div>
        <div>
          <NumberField
            label="USD / ILS rate"
            prefix="₪"
            step={0.01}
            value={Number(rate.toFixed(4))}
            onChange={(n) => onChange({ usdRate: n })}
            highlight={overrides.usdRate !== null}
          />
          <Slider label="USD / ILS rate" value={rate} min={2.5} max={5} step={0.005} onChange={(n) => onChange({ usdRate: n })} />
          <div className="mt-1 flex justify-between text-[11px] text-slate-400 tabular-nums">
            <span>₪2.50</span>
            <span>{overrides.usdRate === null ? 'Using each batch’s own rate' : `Live ₪${liveRate.toFixed(4)}`}</span>
            <span>₪5.00</span>
          </div>
        </div>
      </div>
    </Card>
  )
}
