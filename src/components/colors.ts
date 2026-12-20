/** One meaning per color, used consistently across every chart and table. */
export const SERIES = {
  net: { label: 'Net Payout', color: '#10b981', dot: 'bg-emerald-500' },
  incomeTax: { label: 'Income Tax', color: '#f43f5e', dot: 'bg-rose-500' },
  capitalTax: { label: 'Capital Gains Tax', color: '#f59e0b', dot: 'bg-amber-500' },
  fees: { label: 'Broker Fees', color: '#94a3b8', dot: 'bg-slate-400' },
} as const

export type SeriesKey = keyof typeof SERIES
export const SERIES_ORDER: SeriesKey[] = ['net', 'incomeTax', 'capitalTax', 'fees']
