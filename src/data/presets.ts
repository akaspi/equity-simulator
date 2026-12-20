import { DEFAULT_RATES, NO_OVERRIDES, type GrantBatch, type GrantType, type Scenario } from '../utils/equityCalculator'
import { uid } from '../utils/id'
import { FALLBACK_USD_ILS } from '../utils/fxRate'

type GrantInput = Pick<GrantBatch, 'type' | 'label' | 'amount' | 'grantPrice' | 'sellPrice'> &
  Partial<Pick<GrantBatch, 'usdRate' | 'liveRate' | 'incomeTaxRate' | 'capitalTaxRate' | 'feeRate'>>

/**
 * A grant follows the live USD/ILS rate unless an explicit `usdRate` is given.
 * The stored `usdRate` is then only the offline fallback.
 */
export function makeGrant(input: GrantInput, id = uid()): GrantBatch {
  return {
    id,
    ...DEFAULT_RATES[input.type],
    usdRate: FALLBACK_USD_ILS,
    liveRate: input.usdRate === undefined,
    ...input,
  }
}

export function blankGrant(type: GrantType, label: string): GrantBatch {
  return makeGrant({ type, label, amount: 0, grantPrice: 0, sellPrice: 0 })
}

/** The app starts with no scenarios. */
export function defaultScenarios(): Scenario[] {
  return []
}

export function emptyBatches(): GrantBatch[] {
  return [blankGrant('RSU', 'RSU'), blankGrant('ESOP', 'ESOP')]
}

export function newScenario(index: number): Scenario {
  return {
    id: uid('s'),
    name: `Scenario ${index}`,
    overrides: { ...NO_OVERRIDES },
    grants: emptyBatches(),
  }
}
