import type { Totals } from '../utils/equityCalculator'
import { fmtIls, fmtPct, fmtUsd } from '../utils/format'
import { SERIES, SERIES_ORDER } from './colors'
import { Card, CardHeader } from './ui'

/** Stacked horizontal bar: how every gross dollar splits into net, taxes and fees. */
export function Breakdown({ totals, title = 'Where the money goes' }: { totals: Totals; title?: string }) {
  const values = {
    net: Math.max(0, totals.totalNetUsd),
    incomeTax: totals.incomeTax,
    capitalTax: totals.capitalTax,
    fees: totals.fees,
  }
  const base = values.net + values.incomeTax + values.capitalTax + values.fees
  const share = (v: number) => (base > 0 ? v / base : 0)
  const negativeNet = totals.totalNetUsd < 0

  return (
    <Card>
      <CardHeader title={title} subtitle="Split of gross proceeds into payout, taxes and fees" />
      <div className="p-5">
        <div
          className="flex h-4 w-full gap-[2px] overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
          role="img"
          aria-label={SERIES_ORDER.map((k) => `${SERIES[k].label} ${fmtPct(share(values[k]))}`).join(', ')}
        >
          {SERIES_ORDER.map((k) =>
            values[k] > 0 ? (
              <div
                key={k}
                className="h-full transition-[width] duration-500 ease-out first:rounded-l-full last:rounded-r-full"
                style={{ width: `${share(values[k]) * 100}%`, backgroundColor: SERIES[k].color }}
                title={`${SERIES[k].label}: ${fmtUsd(values[k])} (${fmtPct(share(values[k]))})`}
              />
            ) : null,
          )}
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-y-2.5">
          {SERIES_ORDER.map((k) => (
            <div key={k} className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-2 dark:border-slate-800">
              <dt className="flex items-center gap-2 text-sm whitespace-nowrap text-slate-600 dark:text-slate-300">
                <span className={`size-2.5 rounded-sm ${SERIES[k].dot}`} />
                {SERIES[k].label}
              </dt>
              <dd className="text-right tabular-nums">
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100">{fmtUsd(k === 'net' ? totals.totalNetUsd : values[k])}</span>
                <span className="ml-2 inline-block w-12 text-xs text-slate-400">{fmtPct(share(values[k]))}</span>
              </dd>
            </div>
          ))}
        </dl>

        {negativeNet && (
          <p className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/10 dark:text-rose-300">
            Net is negative: income tax on the grant value exceeds what the sale brings in at this price.
          </p>
        )}
        {base === 0 && <p className="mt-4 text-xs text-slate-400">Fill in your batches, or press Simulate to try example numbers.</p>}
        {base > 0 && (
          <p className="mt-4 text-xs text-slate-400 tabular-nums">
            Net in shekels: <span className="font-medium text-slate-600 dark:text-slate-300">{fmtIls(totals.totalNetIls)}</span>
          </p>
        )}
      </div>
    </Card>
  )
}
