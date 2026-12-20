import { Copy, Dices, Plus, RotateCcw, Trash2 } from 'lucide-react'
import type { Dispatch } from 'react'
import type { Action } from '../hooks/useAppState'
import { effectiveGrants, scenarioTotals, type Scenario } from '../utils/equityCalculator'
import { isMissing } from '../utils/simulate'
import { Breakdown } from './Breakdown'
import { GrantCard } from './GrantCard'
import { KpiBar } from './KpiBar'
import { WhatIfPanel } from './WhatIfPanel'
import { Button, Card } from './ui'

export function ScenarioView({
  scenario,
  liveRate,
  dispatch,
}: {
  scenario: Scenario
  liveRate: number
  dispatch: Dispatch<Action>
}) {
  const id = scenario.id
  const totals = scenarioTotals(scenario, liveRate)
  const effective = effectiveGrants(scenario, liveRate)
  const canSimulate = scenario.grants.some(isMissing)
  const isEmpty = scenario.grants.every((g) => g.amount === 0 && g.grantPrice === 0 && g.sellPrice === 0)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          aria-label="Scenario name"
          value={scenario.name}
          onChange={(e) => dispatch({ type: 'renameScenario', scenarioId: id, name: e.target.value })}
          className="-ml-1.5 min-w-0 rounded-lg bg-transparent px-1.5 py-0.5 text-xl font-semibold tracking-tight text-slate-900 outline-none hover:bg-slate-100 focus:bg-white focus:ring-2 focus:ring-emerald-500/30 sm:text-2xl dark:text-white dark:hover:bg-slate-800/60 dark:focus:bg-slate-900"
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            size="sm"
            disabled={!canSimulate}
            onClick={() => dispatch({ type: 'simulate', scenarioId: id })}
            title={canSimulate ? 'Fill the empty fields with random example numbers' : 'Every batch is already filled in'}
          >
            <Dices size={14} /> Simulate
          </Button>
          <Button size="sm" onClick={() => dispatch({ type: 'duplicateScenario', scenarioId: id })}>
            <Copy size={13} /> Duplicate scenario
          </Button>
          <Button
            size="sm"
            disabled={isEmpty && scenario.grants.length === 2}
            onClick={() => dispatch({ type: 'clearScenario', scenarioId: id })}
            title="Replace the batches with one empty RSU and one empty ESOP batch"
          >
            <RotateCcw size={13} /> Clear
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => {
              if (confirm(`Delete “${scenario.name}”? This can't be undone.`)) dispatch({ type: 'deleteScenario', scenarioId: id })
            }}
          >
            <Trash2 size={13} /> Delete
          </Button>
        </div>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Grant batches</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {scenario.grants.length} {scenario.grants.length === 1 ? 'batch' : 'batches'} · edits save automatically in this browser
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => dispatch({ type: 'addGrant', scenarioId: id, grantType: 'RSU' })}>
              <Plus size={13} /> RSU batch
            </Button>
            <Button size="sm" onClick={() => dispatch({ type: 'addGrant', scenarioId: id, grantType: 'ESOP' })}>
              <Plus size={13} /> ESOP batch
            </Button>
          </div>
        </div>

        {scenario.grants.length === 0 ? (
          <Card className="grid place-items-center px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">No batches yet</p>
            <p className="mt-1 text-xs text-slate-500">Add an RSU or ESOP batch to start modelling this sale.</p>
            <div className="mt-4 flex gap-2">
              <Button variant="primary" size="sm" onClick={() => dispatch({ type: 'addGrant', scenarioId: id, grantType: 'RSU' })}>
                <Plus size={13} /> RSU batch
              </Button>
              <Button size="sm" onClick={() => dispatch({ type: 'addGrant', scenarioId: id, grantType: 'ESOP' })}>
                <Plus size={13} /> ESOP batch
              </Button>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {scenario.grants.map((g, i) => (
              <GrantCard
                key={g.id}
                grant={g}
                effective={effective[i]}
                liveRate={liveRate}
                sellOverridden={scenario.overrides.sellPrice !== null}
                rateOverridden={scenario.overrides.usdRate !== null}
                onChange={(patch) => dispatch({ type: 'updateGrant', scenarioId: id, grantId: g.id, patch })}
                onDuplicate={() => dispatch({ type: 'duplicateGrant', scenarioId: id, grantId: g.id })}
                onDelete={() => dispatch({ type: 'deleteGrant', scenarioId: id, grantId: g.id })}
              />
            ))}
          </div>
        )}
      </div>
      <KpiBar totals={totals} />

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <WhatIfPanel
            scenario={scenario}
            liveRate={liveRate}
            onChange={(patch) => dispatch({ type: 'setOverrides', scenarioId: id, patch })}
            onReset={() => dispatch({ type: 'resetOverrides', scenarioId: id })}
          />
        </div>
        <div className="lg:col-span-2">
          <Breakdown totals={totals} />
        </div>
      </div>
    </div>
  )
}
