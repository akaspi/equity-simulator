import { useEffect, useReducer } from 'react'
import { NO_OVERRIDES, type GrantBatch, type GrantType, type Scenario, type WhatIfOverrides } from '../utils/equityCalculator'
import { blankGrant, emptyBatches, newScenario } from '../data/presets'
import { uid } from '../utils/id'
import { simulateMissing } from '../utils/simulate'
import { FALLBACK_USD_ILS } from '../utils/fxRate'

const STORAGE_KEY = 'equity-sim:state:v3'

export interface AppState {
  scenarios: Scenario[]
  /** The open scenario's id ('' when there are none). */
  activeTab: string
}

export type Action =
  | { type: 'setTab'; tab: string }
  | { type: 'updateGrant'; scenarioId: string; grantId: string; patch: Partial<GrantBatch> }
  | { type: 'addGrant'; scenarioId: string; grantType: GrantType }
  | { type: 'duplicateGrant'; scenarioId: string; grantId: string }
  | { type: 'deleteGrant'; scenarioId: string; grantId: string }
  | { type: 'setOverrides'; scenarioId: string; patch: Partial<WhatIfOverrides> }
  | { type: 'resetOverrides'; scenarioId: string }
  | { type: 'renameScenario'; scenarioId: string; name: string }
  | { type: 'addScenario'; simulate?: boolean }
  | { type: 'duplicateScenario'; scenarioId: string }
  | { type: 'deleteScenario'; scenarioId: string }
  | { type: 'clearScenario'; scenarioId: string }
  | { type: 'simulate'; scenarioId: string }
  | { type: 'resetAll' }

function initialState(): AppState {
  return { scenarios: [], activeTab: '' }
}

function mapScenario(state: AppState, id: string, fn: (s: Scenario) => Scenario): AppState {
  return { ...state, scenarios: state.scenarios.map((s) => (s.id === id ? fn(s) : s)) }
}

function nextLabel(grants: GrantBatch[], type: GrantType): string {
  const n = grants.filter((g) => g.type === type).length + 1
  return n === 1 ? type : `${type} Batch ${n}`
}

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'setTab':
      return { ...state, activeTab: action.tab }

    case 'updateGrant':
      return mapScenario(state, action.scenarioId, (s) => ({
        ...s,
        grants: s.grants.map((g) => (g.id === action.grantId ? { ...g, ...action.patch } : g)),
      }))

    case 'addGrant':
      return mapScenario(state, action.scenarioId, (s) => {
        const last = s.grants[s.grants.length - 1]
        const g = blankGrant(action.grantType, nextLabel(s.grants, action.grantType))
        // Sensible starting point: inherit the last batch's prices and tax rate.
        if (last) {
          g.sellPrice = last.sellPrice
          g.grantPrice = last.grantPrice
          g.capitalTaxRate = last.capitalTaxRate
          g.liveRate = last.liveRate
          g.usdRate = last.usdRate
        }
        return { ...s, grants: [...s.grants, g] }
      })

    case 'duplicateGrant':
      return mapScenario(state, action.scenarioId, (s) => {
        const i = s.grants.findIndex((g) => g.id === action.grantId)
        if (i < 0) return s
        const copy = { ...s.grants[i], id: uid(), label: `${s.grants[i].label} (copy)` }
        const grants = [...s.grants]
        grants.splice(i + 1, 0, copy)
        return { ...s, grants }
      })

    case 'deleteGrant':
      return mapScenario(state, action.scenarioId, (s) => ({
        ...s,
        grants: s.grants.filter((g) => g.id !== action.grantId),
      }))

    case 'setOverrides':
      return mapScenario(state, action.scenarioId, (s) => ({ ...s, overrides: { ...s.overrides, ...action.patch } }))

    case 'resetOverrides':
      return mapScenario(state, action.scenarioId, (s) => ({ ...s, overrides: { ...NO_OVERRIDES } }))

    case 'renameScenario':
      return mapScenario(state, action.scenarioId, (s) => ({ ...s, name: action.name }))

    case 'addScenario': {
      // Number after the highest "Scenario N" so names stay unique after deletes.
      const used = state.scenarios.map((s) => Number(/^Scenario (\d+)$/.exec(s.name)?.[1] ?? 0))
      const s = newScenario(Math.max(0, ...used) + 1)
      if (action.simulate) s.grants = simulateMissing(s.grants)
      return { scenarios: [...state.scenarios, s], activeTab: s.id }
    }

    case 'duplicateScenario': {
      const src = state.scenarios.find((s) => s.id === action.scenarioId)
      if (!src) return state
      const s: Scenario = {
        ...src,
        id: uid('s'),
        name: `${src.name} (copy)`,
        grants: src.grants.map((g) => ({ ...g, id: uid() })),
        overrides: { ...src.overrides },
      }
      return { scenarios: [...state.scenarios, s], activeTab: s.id }
    }

    case 'deleteScenario': {
      const i = state.scenarios.findIndex((s) => s.id === action.scenarioId)
      const scenarios = state.scenarios.filter((s) => s.id !== action.scenarioId)
      // Open the neighbouring tab, or nothing if this was the last one.
      const activeTab = state.activeTab === action.scenarioId ? (scenarios[Math.min(i, scenarios.length - 1)]?.id ?? '') : state.activeTab
      return { scenarios, activeTab }
    }

    case 'clearScenario':
      return mapScenario(state, action.scenarioId, (s) => ({ ...s, grants: emptyBatches(), overrides: { ...NO_OVERRIDES } }))

    case 'simulate':
      return mapScenario(state, action.scenarioId, (s) => ({ ...s, grants: simulateMissing(s.grants) }))

    case 'resetAll':
      return initialState()
  }
}

// --- persistence -----------------------------------------------------------

const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
const numOrNull = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)

function sanitizeGrant(raw: unknown): GrantBatch | null {
  if (!raw || typeof raw !== 'object') return null
  const g = raw as Record<string, unknown>
  if (g.type !== 'RSU' && g.type !== 'ESOP') return null
  return {
    id: typeof g.id === 'string' ? g.id : uid(),
    type: g.type,
    label: typeof g.label === 'string' ? g.label : g.type,
    amount: num(g.amount),
    grantPrice: num(g.grantPrice),
    sellPrice: num(g.sellPrice),
    usdRate: num(g.usdRate, FALLBACK_USD_ILS),
    liveRate: g.liveRate !== false,
    incomeTaxRate: num(g.incomeTaxRate),
    capitalTaxRate: num(g.capitalTaxRate, 0.28),
    feeRate: num(g.feeRate, 0.001),
  }
}

function sanitizeScenario(raw: unknown): Scenario | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Record<string, unknown>
  if (typeof s.id !== 'string' || !Array.isArray(s.grants)) return null
  const o = (s.overrides ?? {}) as Record<string, unknown>
  return {
    id: s.id,
    name: typeof s.name === 'string' ? s.name : 'Scenario',
    grants: s.grants.map(sanitizeGrant).filter((g): g is GrantBatch => g !== null),
    overrides: { sellPrice: numOrNull(o.sellPrice), usdRate: numOrNull(o.usdRate) },
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return initialState()
    const parsed = JSON.parse(raw) as Partial<AppState>
    const scenarios = (parsed.scenarios ?? []).map(sanitizeScenario).filter((s): s is Scenario => s !== null)
    const valid = scenarios.some((s) => s.id === parsed.activeTab)
    return { scenarios, activeTab: valid ? (parsed.activeTab as string) : (scenarios[0]?.id ?? '') }
  } catch {
    return initialState()
  }
}

export function useAppState() {
  const [state, dispatch] = useReducer(reducer, undefined, loadState)

  useEffect(() => {
    // Debounced so typing in a field doesn't hammer localStorage.
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
      } catch {
        /* storage full or disabled — the app still works, just won't persist */
      }
    }, 250)
    return () => clearTimeout(t)
  }, [state])

  return [state, dispatch] as const
}
