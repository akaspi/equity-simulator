import { ArrowDownRight, Banknote, Coins, Landmark } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Totals } from '../utils/equityCalculator'
import { fmtInt, fmtIls, fmtPct, fmtUsd } from '../utils/format'
import { cx } from './ui'

function Kpi({ label, value, sub, icon, accent }: { label: string; value: string; sub: ReactNode; icon: ReactNode; accent?: 'net' | 'tax' }) {
  return (
    <div
      className={cx(
        'relative overflow-hidden rounded-2xl border p-4 sm:p-5',
        accent === 'net'
          ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/25 dark:bg-emerald-500/[0.07]'
          : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900/70',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">{label}</span>
        <span
          className={cx(
            'grid size-7 place-items-center rounded-lg',
            accent === 'net' && 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
            accent === 'tax' && 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
            !accent && 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
          )}
        >
          {icon}
        </span>
      </div>
      <div
        className={cx(
          'mt-2 truncate text-2xl font-semibold tracking-tight tabular-nums sm:text-[1.7rem]',
          accent === 'net' ? 'text-emerald-700 dark:text-emerald-300' : accent === 'tax' ? 'text-rose-600 dark:text-rose-300' : 'text-slate-900 dark:text-white',
        )}
      >
        {value}
      </div>
      <div className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">{sub}</div>
    </div>
  )
}

export function KpiBar({ totals }: { totals: Totals }) {
  const avgRate = totals.totalNetUsd !== 0 ? totals.totalNetIls / totals.totalNetUsd : 0
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi label="Total Gross" value={fmtUsd(totals.totalGross)} sub={`${fmtInt(totals.units)} shares & options`} icon={<Coins size={15} />} />
      <Kpi
        label="Taxes & Fees"
        value={fmtUsd(totals.totalDeductions)}
        sub={
          <span className="inline-flex items-center gap-1">
            <ArrowDownRight size={12} className="text-rose-500" />
            {fmtPct(totals.effectiveRate)} effective rate
          </span>
        }
        icon={<Landmark size={15} />}
        accent="tax"
      />
      <Kpi label="Total Net (USD)" value={fmtUsd(totals.totalNetUsd)} sub={`${fmtPct(1 - totals.effectiveRate)} of gross kept`} icon={<Banknote size={15} />} accent="net" />
      <Kpi
        label="Total Net (ILS)"
        value={fmtIls(totals.totalNetIls)}
        sub={avgRate ? `at avg ₪${avgRate.toFixed(4)} / $1` : '—'}
        icon={<span className="text-sm font-semibold">₪</span>}
        accent="net"
      />
    </div>
  )
}
