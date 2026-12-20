import { Dices, Download, FileJson, FileSpreadsheet, LineChart, Moon, Plus, RefreshCw, RotateCcw, Sun, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ScenarioView } from './components/ScenarioView'
import { Button, Menu, MenuItem, MenuLabel, cx } from './components/ui'
import { useAppState } from './hooks/useAppState'
import { useLiveRate, type LiveRate } from './hooks/useLiveRate'
import { exportScenario } from './utils/export'

function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try {
      localStorage.setItem('equity-sim:theme', dark ? 'dark' : 'light')
    } catch {
      /* ignore */
    }
  }, [dark])
  return [dark, () => setDark((d) => !d)] as const
}

function RatePill({ live }: { live: LiveRate }) {
  const { status, quote, rate, refresh } = live
  const asOf = quote?.asOf ? new Date(quote.asOf + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : null
  const title =
    status === 'live'
      ? `Live rate from ${quote?.source}${quote?.asOf ? `, as of ${quote.asOf}` : ''}. Click to refresh.`
      : status === 'cached'
        ? `Couldn't reach the rate service. Using the last rate fetched (${quote?.asOf}). Click to retry.`
        : status === 'fallback'
          ? `Couldn't reach the rate service. Using a default of ₪${rate}. Click to retry.`
          : 'Fetching the latest USD/ILS rate…'
  return (
    <button
      type="button"
      onClick={refresh}
      title={title}
      className="group inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs tabular-nums transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800"
    >
      {status === 'live' && (
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
        </span>
      )}
      {(status === 'cached' || status === 'fallback') && <WifiOff size={13} className="text-amber-500" />}
      {status === 'loading' && <RefreshCw size={13} className="animate-spin text-slate-400" />}
      <span className="font-semibold text-slate-800 dark:text-slate-100">USD/ILS ₪{rate.toFixed(4)}</span>
      <span className="hidden text-slate-400 sm:inline">
        {status === 'live' ? (asOf ? `live · ${asOf}` : 'live') : status === 'loading' ? 'updating' : status === 'cached' ? 'offline · cached' : 'offline · default'}
      </span>
      <RefreshCw size={12} className="hidden text-slate-400 group-hover:inline" />
    </button>
  )
}

function EmptyState({ onNew, onExample }: { onNew: () => void; onExample: () => void }) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center sm:py-24">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/20">
        <LineChart size={26} />
      </div>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">Model your first sale</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        A scenario is one sale of RSUs and/or ESOP options. Enter your own numbers to see what you'd take home after Section 102 taxes and fees, or
        start from a random example.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button variant="primary" onClick={onNew}>
          <Plus size={15} /> New scenario
        </Button>
        <Button onClick={onExample}>
          <Dices size={15} /> Try an example
        </Button>
      </div>
      <p className="mt-6 text-xs text-slate-400">Everything stays in this browser. Nothing is uploaded.</p>
    </div>
  )
}

export default function App() {
  const [state, dispatch] = useAppState()
  const [dark, toggleTheme] = useTheme()
  const live = useLiveRate()
  const { scenarios, activeTab } = state
  const active = scenarios.find((s) => s.id === activeTab) ?? scenarios[0] ?? null

  const tabClass = (on: boolean) =>
    cx(
      'relative inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium whitespace-nowrap transition-colors',
      on
        ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-white dark:ring-slate-700'
        : 'text-slate-500 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-100',
    )

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-slate-50/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 place-items-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/30">
              <LineChart size={18} strokeWidth={2.4} />
            </div>
            <div className="leading-tight">
              <div className="text-[15px] font-semibold tracking-tight">Equity Simulator</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Israeli Section 102 · capital gains track</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RatePill live={live} />
            <Menu
              trigger={(_, toggle) => (
                <Button onClick={toggle} aria-haspopup="menu">
                  <Download size={14} /> Export
                </Button>
              )}
            >
              {(close) => (
                <>
                  {active && (
                    <>
                      <MenuLabel>{active.name}</MenuLabel>
                      <MenuItem icon={<FileSpreadsheet size={14} />} onClick={() => (exportScenario(active, 'csv', live.rate), close())}>
                        Scenario as CSV
                      </MenuItem>
                      <MenuItem icon={<FileJson size={14} />} onClick={() => (exportScenario(active, 'json', live.rate), close())}>
                        Scenario as JSON
                      </MenuItem>
                      <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                    </>
                  )}
                  <MenuItem
                    tone="danger"
                    icon={<RotateCcw size={14} />}
                    onClick={() => {
                      close()
                      if (confirm('Delete all scenarios and start over? This can’t be undone.')) dispatch({ type: 'resetAll' })
                    }}
                  >
                    Delete all scenarios
                  </MenuItem>
                </>
              )}
            </Menu>
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title="Toggle theme">
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </Button>
          </div>
        </div>

        <nav className="mx-auto max-w-7xl px-4 pb-3 sm:px-6" aria-label="Scenarios">
          <div className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-0.5 [scrollbar-width:none]">
            {scenarios.map((s) => (
              <button key={s.id} type="button" className={tabClass(s.id === active?.id)} onClick={() => dispatch({ type: 'setTab', tab: s.id })}>
                {s.name || 'Untitled'}
              </button>
            ))}
            <button type="button" className={tabClass(false)} onClick={() => dispatch({ type: 'addScenario' })} title="Create a custom scenario">
              <Plus size={14} /> New scenario
            </button>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {active ? (
          <ScenarioView key={active.id} scenario={active} liveRate={live.rate} dispatch={dispatch} />
        ) : (
          <EmptyState onNew={() => dispatch({ type: 'addScenario' })} onExample={() => dispatch({ type: 'addScenario', simulate: true })} />
        )}
      </main>

      <footer className="mx-auto max-w-7xl px-4 pb-10 text-xs leading-relaxed text-slate-400 sm:px-6">
        <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
          Estimates only, not tax advice. Calculations follow a simplified Section 102 capital gains track model. Your edits are
          stored only in this browser. Exchange rate: {live.quote?.source ?? 'default'}.
        </div>
      </footer>
    </div>
  )
}
