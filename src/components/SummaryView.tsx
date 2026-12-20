import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { hasOverrides, scenarioTotals, sumTotals, type Scenario, type Totals } from '../utils/equityCalculator'
import { fmtCompactUsd, fmtIls, fmtInt, fmtPct, fmtUsd } from '../utils/format'
import { Breakdown } from './Breakdown'
import { SERIES, SERIES_ORDER } from './colors'
import { KpiBar } from './KpiBar'
import { Badge, Card, CardHeader, cx } from './ui'

const ROWS: { key: keyof Totals | 'kept'; label: string; fmt: (t: Totals) => string; tone?: string; strong?: boolean }[] = [
  { key: 'units', label: 'Shares & options', fmt: (t) => fmtInt(t.units) },
  { key: 'totalGross', label: 'Gross proceeds', fmt: (t) => fmtUsd(t.totalGross) },
  { key: 'incomeTax', label: 'Income tax', fmt: (t) => `−${fmtUsd(t.incomeTax)}`, tone: 'text-rose-600 dark:text-rose-400' },
  { key: 'capitalTax', label: 'Capital gains tax', fmt: (t) => `−${fmtUsd(t.capitalTax)}`, tone: 'text-amber-600 dark:text-amber-400' },
  { key: 'fees', label: 'Broker fees', fmt: (t) => `−${fmtUsd(t.fees)}`, tone: 'text-slate-500 dark:text-slate-400' },
  { key: 'effectiveRate', label: 'Effective tax rate', fmt: (t) => fmtPct(t.effectiveRate) },
  { key: 'totalNetUsd', label: 'Net (USD)', fmt: (t) => fmtUsd(t.totalNetUsd), tone: 'text-emerald-700 dark:text-emerald-400', strong: true },
  { key: 'totalNetIls', label: 'Net (₪ ILS)', fmt: (t) => fmtIls(t.totalNetIls), tone: 'text-emerald-700 dark:text-emerald-400', strong: true },
]

export function SummaryView({ scenarios, liveRate, onOpen }: { scenarios: Scenario[]; liveRate: number; onOpen: (id: string) => void }) {
  const perScenario = scenarios.map((s) => ({ s, t: scenarioTotals(s, liveRate) }))
  const combined = sumTotals(perScenario.map((x) => x.t))

  const chartData = perScenario.map(({ s, t }) => ({
    name: s.name,
    net: Math.max(0, t.totalNetUsd),
    incomeTax: t.incomeTax,
    capitalTax: t.capitalTax,
    fees: t.fees,
  }))

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl dark:text-white">All sales summary</h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Combined across {scenarios.length} {scenarios.length === 1 ? 'scenario' : 'scenarios'}, including any active what-if overrides.
        </p>
      </div>

      <KpiBar totals={combined} />

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader title="Proceeds by sale" subtitle="Gross proceeds per scenario, split into payout, taxes and fees" />
          <div className="h-72 px-2 pt-4 pb-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 12, left: 4, bottom: 0 }} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke="currentColor" className="text-slate-200 dark:text-slate-800" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'currentColor' }} className="text-slate-500" />
                <YAxis tickFormatter={fmtCompactUsd} tickLine={false} axisLine={false} width={56} tick={{ fontSize: 11, fill: 'currentColor' }} className="text-slate-400" />
                <Tooltip cursor={{ fill: 'rgba(148,163,184,0.12)' }} content={<ChartTooltip />} />
                {SERIES_ORDER.map((k, i) => (
                  <Bar key={k} dataKey={k} stackId="a" fill={SERIES[k].color} radius={i === SERIES_ORDER.length - 1 ? [4, 4, 0, 0] : 0} maxBarSize={72} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 px-5 pb-5 text-xs text-slate-500 dark:text-slate-400">
            {SERIES_ORDER.map((k) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className={`size-2.5 rounded-sm ${SERIES[k].dot}`} /> {SERIES[k].label}
              </span>
            ))}
          </div>
        </Card>
        <div className="lg:col-span-2">
          <Breakdown totals={combined} title="Combined breakdown" />
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardHeader title="Side-by-side comparison" subtitle="Click a scenario name to open it" />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm tabular-nums">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/70 text-left text-[11px] tracking-wider text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <th className="sticky left-0 bg-inherit px-5 py-2.5 font-semibold">Metric</th>
                {perScenario.map(({ s }) => (
                  <th key={s.id} className="px-4 py-2.5 text-right font-semibold">
                    <button type="button" onClick={() => onOpen(s.id)} className="tracking-wider uppercase hover:text-emerald-600 dark:hover:text-emerald-400">
                      {s.name}
                    </button>
                    {hasOverrides(s.overrides) && (
                      <span className="ml-1.5 align-middle">
                        <Badge tone="warn">What-if</Badge>
                      </span>
                    )}
                  </th>
                ))}
                <th className="bg-emerald-50/70 px-5 py-2.5 text-right font-semibold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">Combined</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.key} className={cx('border-b border-slate-100 last:border-0 dark:border-slate-800', row.strong && 'bg-slate-50/40 dark:bg-slate-800/20')}>
                  <th scope="row" className="sticky left-0 bg-white px-5 py-2.5 text-left font-medium text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                    {row.label}
                  </th>
                  {perScenario.map(({ s, t }) => (
                    <td key={s.id} className={cx('px-4 py-2.5 text-right', row.tone ?? 'text-slate-800 dark:text-slate-200', row.strong && 'font-semibold')}>
                      {row.fmt(t)}
                    </td>
                  ))}
                  <td className={cx('bg-emerald-50/40 px-5 py-2.5 text-right font-semibold dark:bg-emerald-500/[0.06]', row.tone ?? 'text-slate-900 dark:text-white')}>
                    {row.fmt(combined)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { dataKey?: unknown; value?: unknown }[]; label?: unknown }) {
  if (!active || !payload?.length) return null
  const total = payload.reduce((a, p) => a + Number(p.value ?? 0), 0)
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-1.5 font-semibold text-slate-900 dark:text-white">{String(label)}</div>
      {[...payload].reverse().map((p) => {
        const k = p.dataKey as keyof typeof SERIES
        return (
          <div key={k} className="flex items-center justify-between gap-6 py-0.5 tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
              <span className={`size-2 rounded-sm ${SERIES[k].dot}`} /> {SERIES[k].label}
            </span>
            <span className="font-medium text-slate-800 dark:text-slate-100">{fmtUsd(Number(p.value))}</span>
          </div>
        )
      })}
      <div className="mt-1 flex justify-between border-t border-slate-100 pt-1 font-semibold text-slate-900 tabular-nums dark:border-slate-800 dark:text-white">
        <span>Gross</span>
        <span>{fmtUsd(total)}</span>
      </div>
    </div>
  )
}
