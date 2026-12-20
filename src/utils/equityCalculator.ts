/**
 * Equity calculation engine — Israeli Section 102 capital gains track.
 *
 * Pure functions only: no React, no side effects. Every figure in the UI is
 * derived from these functions, so they are the single source of truth.
 */

export type GrantType = 'RSU' | 'ESOP'

export interface GrantBatch {
  id: string
  type: GrantType
  label: string
  /** Number of shares (RSU) or options (ESOP). */
  amount: number
  /** USD. RSU: grant-date value per share. ESOP: exercise price. */
  grantPrice: number
  /** USD per share at sale. */
  sellPrice: number
  /** ILS per 1 USD. Used as-is when `liveRate` is false (a manual rate). */
  usdRate: number
  /** When true, the batch uses the live USD/ILS rate fetched at load time. */
  liveRate: boolean
  /** Fraction, e.g. 0.62. Applies to RSU only. */
  incomeTaxRate: number
  /** Fraction, e.g. 0.28 (25% + 3% surtax) or 0.30 (25% + 5% surtax). */
  capitalTaxRate: number
  /** Fraction, e.g. 0.001 for 0.1%. */
  feeRate: number
}

export interface GrantResult {
  totalGross: number
  grantValue: number
  incomeTax: number
  capitalGain: number
  capitalTax: number
  fees: number
  totalNetUsd: number
  totalNetIls: number
}

export interface Totals {
  totalGross: number
  incomeTax: number
  capitalTax: number
  fees: number
  /** incomeTax + capitalTax + fees */
  totalDeductions: number
  /** totalDeductions / totalGross (0 when gross is 0). */
  effectiveRate: number
  totalNetUsd: number
  totalNetIls: number
  /** Number of shares + options across batches. */
  units: number
}

export const DEFAULT_RATES = {
  RSU: { incomeTaxRate: 0.62, capitalTaxRate: 0.28, feeRate: 0.001 },
  ESOP: { incomeTaxRate: 0, capitalTaxRate: 0.28, feeRate: 0.001 },
} as const satisfies Record<GrantType, Pick<GrantBatch, 'incomeTaxRate' | 'capitalTaxRate' | 'feeRate'>>

const finite = (n: number) => (Number.isFinite(n) ? n : 0)

export function calculateGrant(g: GrantBatch): GrantResult {
  const amount = finite(g.amount)
  const grantPrice = finite(g.grantPrice)
  const sellPrice = finite(g.sellPrice)
  const usdRate = finite(g.usdRate)

  if (g.type === 'RSU') {
    const totalGross = amount * sellPrice
    const grantValue = amount * grantPrice
    const incomeTax = grantValue * finite(g.incomeTaxRate)
    const capitalGain = Math.max(0, totalGross - grantValue)
    const capitalTax = capitalGain * finite(g.capitalTaxRate)
    const fees = totalGross * finite(g.feeRate)
    const totalNetUsd = totalGross - incomeTax - capitalTax - fees
    return {
      totalGross,
      grantValue,
      incomeTax,
      capitalGain,
      capitalTax,
      fees,
      totalNetUsd,
      totalNetIls: totalNetUsd * usdRate,
    }
  }

  // ESOP — profit spread above the exercise price, all taxed as capital gain.
  const totalGross = Math.max(0, amount * (sellPrice - grantPrice))
  const capitalTax = totalGross * finite(g.capitalTaxRate)
  const fees = totalGross * finite(g.feeRate)
  const totalNetUsd = totalGross - capitalTax - fees
  return {
    totalGross,
    grantValue: amount * grantPrice,
    incomeTax: 0,
    capitalGain: totalGross,
    capitalTax,
    fees,
    totalNetUsd,
    totalNetIls: totalNetUsd * usdRate,
  }
}

export function emptyTotals(): Totals {
  return {
    totalGross: 0,
    incomeTax: 0,
    capitalTax: 0,
    fees: 0,
    totalDeductions: 0,
    effectiveRate: 0,
    totalNetUsd: 0,
    totalNetIls: 0,
    units: 0,
  }
}

function finalize(t: Totals): Totals {
  t.totalDeductions = t.incomeTax + t.capitalTax + t.fees
  t.effectiveRate = t.totalGross > 0 ? t.totalDeductions / t.totalGross : 0
  return t
}

export function sumTotals(list: Totals[]): Totals {
  const t = emptyTotals()
  for (const x of list) {
    t.totalGross += x.totalGross
    t.incomeTax += x.incomeTax
    t.capitalTax += x.capitalTax
    t.fees += x.fees
    t.totalNetUsd += x.totalNetUsd
    t.totalNetIls += x.totalNetIls
    t.units += x.units
  }
  return finalize(t)
}

export function calculateTotals(grants: GrantBatch[]): Totals {
  const t = emptyTotals()
  for (const g of grants) {
    const r = calculateGrant(g)
    t.totalGross += r.totalGross
    t.incomeTax += r.incomeTax
    t.capitalTax += r.capitalTax
    t.fees += r.fees
    t.totalNetUsd += r.totalNetUsd
    t.totalNetIls += r.totalNetIls
    t.units += finite(g.amount)
  }
  return finalize(t)
}

// ---------------------------------------------------------------------------
// Scenarios & what-if overrides
// ---------------------------------------------------------------------------

export interface WhatIfOverrides {
  /** When set, replaces every batch's sell price. */
  sellPrice: number | null
  /** When set, replaces every batch's USD/ILS rate. */
  usdRate: number | null
}

export interface Scenario {
  id: string
  name: string
  grants: GrantBatch[]
  overrides: WhatIfOverrides
}

export const NO_OVERRIDES: WhatIfOverrides = { sellPrice: null, usdRate: null }

export function hasOverrides(o: WhatIfOverrides): boolean {
  return o.sellPrice !== null || o.usdRate !== null
}

/**
 * Grants exactly as they get calculated. Precedence for the exchange rate:
 * what-if override → live rate (if the batch follows it) → the batch's own rate.
 */
export function effectiveGrants(s: Scenario, liveUsdRate: number | null = null): GrantBatch[] {
  const { sellPrice, usdRate } = s.overrides
  return s.grants.map((g) => ({
    ...g,
    sellPrice: sellPrice ?? g.sellPrice,
    usdRate: usdRate ?? (g.liveRate && liveUsdRate !== null ? liveUsdRate : g.usdRate),
  }))
}

export function scenarioTotals(s: Scenario, liveUsdRate: number | null = null): Totals {
  return calculateTotals(effectiveGrants(s, liveUsdRate))
}
