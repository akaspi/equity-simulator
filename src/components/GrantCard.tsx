import { Copy, Radio, Trash2 } from 'lucide-react'
import { calculateGrant, DEFAULT_RATES, type GrantBatch, type GrantType } from '../utils/equityCalculator'
import { fmtIls, fmtInt, fmtUsd, fromPercent, toPercent } from '../utils/format'
import { Badge, Button, Card, NumberField, Segmented, cx } from './ui'

export function GrantCard({
  grant,
  effective,
  liveRate,
  sellOverridden,
  rateOverridden,
  onChange,
  onDuplicate,
  onDelete,
}: {
  grant: GrantBatch
  /** The grant with overrides / live rate applied — what is actually calculated. */
  effective: GrantBatch
  liveRate: number
  sellOverridden: boolean
  rateOverridden: boolean
  onChange: (patch: Partial<GrantBatch>) => void
  onDuplicate: () => void
  onDelete: () => void
}) {
  const r = calculateGrant(effective)
  const isRsu = grant.type === 'RSU'
  const underwater = !isRsu && effective.sellPrice < effective.grantPrice && grant.amount > 0

  const setType = (type: GrantType) => {
    if (type === grant.type) return
    // Keep auto-style names in sync ("RSU Batch 2" → "ESOP Batch 2"); leave custom names alone.
    const label = grant.label.startsWith(grant.type) ? type + grant.label.slice(grant.type.length) : grant.label
    onChange({ type, label, incomeTaxRate: DEFAULT_RATES[type].incomeTaxRate })
  }

  return (
    <Card className="overflow-hidden">
      {/* header */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <span className={cx('h-6 w-1 rounded-full', isRsu ? 'bg-sky-500' : 'bg-violet-500')} />
        <input
          aria-label="Batch name"
          value={grant.label}
          onChange={(e) => onChange({ label: e.target.value })}
          className="min-w-0 flex-1 rounded-md bg-transparent px-1 py-0.5 text-sm font-semibold text-slate-900 outline-none hover:bg-slate-50 focus:bg-slate-50 focus:ring-2 focus:ring-emerald-500/30 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus:bg-slate-800"
        />
        <Segmented
          ariaLabel="Grant type"
          value={grant.type}
          onChange={setType}
          options={[
            { value: 'RSU', label: 'RSU' },
            { value: 'ESOP', label: 'ESOP' },
          ]}
        />
        <div className="flex items-center">
          <Button variant="ghost" size="icon" onClick={onDuplicate} aria-label={`Duplicate ${grant.label}`} title="Duplicate">
            <Copy size={14} />
          </Button>
          <Button variant="danger" size="icon" onClick={onDelete} aria-label={`Delete ${grant.label}`} title="Delete">
            <Trash2 size={14} />
          </Button>
        </div>
      </div>

      {/* inputs */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 p-4 sm:grid-cols-3 lg:grid-cols-4">
        <NumberField
          label={isRsu ? 'Shares' : 'Options'}
          value={grant.amount}
          step={1}
          emptyWhenZero
          placeholder="e.g. 1000"
          onChange={(n) => onChange({ amount: Math.round(n) })}
        />
        <NumberField
          label={isRsu ? 'Grant price' : 'Exercise price'}
          prefix="$"
          value={grant.grantPrice}
          step={0.01}
          emptyWhenZero
          placeholder="0.00"
          onChange={(n) => onChange({ grantPrice: n })}
        />
        <NumberField
          label="Sell price"
          prefix="$"
          value={grant.sellPrice}
          step={0.01}
          emptyWhenZero
          placeholder="0.00"
          onChange={(n) => onChange({ sellPrice: n })}
          hint={sellOverridden && <span className="text-[11px] text-amber-600 dark:text-amber-400">What-if: ${effective.sellPrice.toFixed(2)}</span>}
        />
        <NumberField
          label="USD / ILS"
          prefix="₪"
          value={grant.liveRate ? Number(liveRate.toFixed(4)) : grant.usdRate}
          step={0.01}
          onChange={(n) => onChange({ usdRate: n, liveRate: false })}
          hint={
            rateOverridden ? (
              <span className="text-[11px] text-amber-600 dark:text-amber-400">What-if: ₪{effective.usdRate.toFixed(4)}</span>
            ) : grant.liveRate ? (
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                <Radio size={11} /> Live rate
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onChange({ liveRate: true })}
                className="text-[11px] text-slate-500 underline decoration-dotted underline-offset-2 hover:text-emerald-600 dark:text-slate-400"
              >
                Manual · use live ₪{liveRate.toFixed(4)}
              </button>
            )
          }
        />
        {isRsu && (
          <NumberField
            label="Income tax"
            suffix="%"
            value={toPercent(grant.incomeTaxRate)}
            step={1}
            onChange={(n) => onChange({ incomeTaxRate: fromPercent(n) })}
            hint={<span className="text-[11px] text-slate-400">Marginal + surtax + Bituach Leumi</span>}
          />
        )}
        <NumberField
          label="Capital gains tax"
          suffix="%"
          value={toPercent(grant.capitalTaxRate)}
          step={1}
          onChange={(n) => onChange({ capitalTaxRate: fromPercent(n) })}
          hint={
            <Segmented
              ariaLabel="Capital gains preset"
              value={toPercent(grant.capitalTaxRate)}
              onChange={(v) => onChange({ capitalTaxRate: fromPercent(v) })}
              options={[
                { value: 28, label: '28%' },
                { value: 30, label: '30%' },
              ]}
            />
          }
        />
        <NumberField label="Broker fee" suffix="%" value={toPercent(grant.feeRate)} step={0.05} onChange={(n) => onChange({ feeRate: fromPercent(n) })} />
        {!isRsu && (
          <div className="col-span-2 flex items-end sm:col-span-1">
            <p className="text-[11px] leading-relaxed text-slate-400">
              Section 102 capital track: no income tax when the exercise price equals the 30-day average at grant.
            </p>
          </div>
        )}
      </div>

      {/* results */}
      <div className="grid grid-cols-2 gap-px border-t border-slate-100 bg-slate-100 text-xs sm:grid-cols-3 lg:grid-cols-6 dark:border-slate-800 dark:bg-slate-800">
        <Stat label={isRsu ? 'Gross' : 'Gross (spread)'} value={fmtUsd(r.totalGross)} />
        <Stat label="Income tax" value={isRsu ? neg(r.incomeTax) : '—'} tone="rose" />
        <Stat label="Capital tax" value={neg(r.capitalTax)} tone="amber" />
        <Stat label="Fees" value={neg(r.fees)} tone="slate" />
        <Stat label="Net USD" value={fmtUsd(r.totalNetUsd)} tone="emerald" strong />
        <Stat label="Net ILS" value={fmtIls(r.totalNetIls)} tone="emerald" strong />
      </div>
      {underwater && (
        <div className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
          <Badge tone="warn">Underwater</Badge> <span className="ml-1">Sell price is below the exercise price, so these {fmtInt(grant.amount)} options are worth nothing.</span>
        </div>
      )}
    </Card>
  )
}

/** Deductions shown as "−$1,234", but a plain "$0" when there's nothing. */
const neg = (n: number) => (n > 0 ? `−${fmtUsd(n)}` : fmtUsd(0))

function Stat({ label, value, tone, strong }: { label: string; value: string; tone?: 'rose' | 'amber' | 'slate' | 'emerald'; strong?: boolean }) {
  return (
    <div className="bg-slate-50/80 px-4 py-2.5 dark:bg-slate-900">
      <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">{label}</div>
      <div
        className={cx(
          'mt-0.5 truncate tabular-nums',
          strong ? 'text-sm font-semibold' : 'text-[13px] font-medium',
          tone === 'rose' && 'text-rose-600 dark:text-rose-400',
          tone === 'amber' && 'text-amber-600 dark:text-amber-400',
          tone === 'slate' && 'text-slate-500 dark:text-slate-400',
          tone === 'emerald' && 'text-emerald-700 dark:text-emerald-400',
          !tone && 'text-slate-900 dark:text-slate-100',
        )}
      >
        {value}
      </div>
    </div>
  )
}
