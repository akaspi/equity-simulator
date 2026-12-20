import { describe, expect, it } from 'vitest'
import { calculateGrant, calculateTotals, effectiveGrants, sumTotals } from './equityCalculator'
import { defaultScenarios, makeGrant, newScenario } from '../data/presets'

const sale = () => [
  makeGrant({ type: 'RSU', label: 'RSU', amount: 2500, grantPrice: 48.2, sellPrice: 121.4, usdRate: 3.7 }),
  makeGrant({ type: 'ESOP', label: 'ESOP', amount: 1200, grantPrice: 48.2, sellPrice: 119.85, usdRate: 3.7 }),
]

// Expected values were computed independently (by hand / Python), not by this engine.

describe('calculateGrant — RSU', () => {
  const rsu = makeGrant({ type: 'RSU', label: 'RSU', amount: 2500, grantPrice: 48.2, sellPrice: 121.4, usdRate: 3.7 })

  it('matches the Section 102 RSU formulas (First Sell)', () => {
    const r = calculateGrant(rsu)
    expect(r.totalGross).toBeCloseTo(303500, 2)
    expect(r.grantValue).toBeCloseTo(120500, 2)
    expect(r.incomeTax).toBeCloseTo(74710, 2)
    expect(r.capitalGain).toBeCloseTo(183000, 2)
    expect(r.capitalTax).toBeCloseTo(51240, 2)
    expect(r.fees).toBeCloseTo(303.5, 2)
    expect(r.totalNetUsd).toBeCloseTo(177246.5, 2)
    expect(r.totalNetIls).toBeCloseTo(655812.05, 2)
  })

  it('never produces a negative capital gain when selling below grant price', () => {
    const r = calculateGrant({ ...rsu, sellPrice: 30 })
    expect(r.capitalGain).toBe(0)
    expect(r.capitalTax).toBe(0)
    expect(r.incomeTax).toBeCloseTo(rsu.amount * rsu.grantPrice * 0.62, 6)
  })
})

describe('calculateGrant — ESOP', () => {
  it('taxes only the spread, as capital gain, with no income tax (First Sell)', () => {
    const r = calculateGrant(
      makeGrant({ type: 'ESOP', label: 'ESOP', amount: 1200, grantPrice: 48.2, sellPrice: 119.85, usdRate: 3.7 }),
    )
    expect(r.totalGross).toBeCloseTo(85980, 2)
    expect(r.incomeTax).toBe(0)
    expect(r.capitalTax).toBeCloseTo(24074.4, 2)
    expect(r.fees).toBeCloseTo(85.98, 2)
    expect(r.totalNetUsd).toBeCloseTo(61819.62, 2)
    expect(r.totalNetIls).toBeCloseTo(228732.594, 2)
  })

  it('uses the 30% rate when configured (Third Sell)', () => {
    const r = calculateGrant(
      makeGrant({ type: 'ESOP', label: 'ESOP', amount: 420, grantPrice: 48.2, sellPrice: 97.3, usdRate: 3.48, capitalTaxRate: 0.3 }),
    )
    expect(r.totalNetUsd).toBeCloseTo(14414.778, 2)
    expect(r.totalNetIls).toBeCloseTo(50163.42744, 2)
  })

  it('is worth zero when underwater (sell below exercise price)', () => {
    const r = calculateGrant(
      makeGrant({ type: 'ESOP', label: 'ESOP', amount: 100, grantPrice: 90, sellPrice: 80, usdRate: 3.6 }),
    )
    expect(r.totalGross).toBe(0)
    expect(r.totalNetUsd).toBe(0)
  })
})

describe('totals & overrides', () => {
  it('aggregates batches and computes the effective rate', () => {
    const t = calculateTotals(sale())
    expect(t.totalGross).toBeCloseTo(303500 + 85980, 2)
    expect(t.totalNetUsd).toBeCloseTo(177246.5 + 61819.62, 2)
    expect(t.effectiveRate).toBeCloseTo(t.totalDeductions / t.totalGross, 10)
    expect(t.totalGross - t.totalDeductions).toBeCloseTo(t.totalNetUsd, 6)
  })

  it('handles an empty scenario without NaN', () => {
    const t = calculateTotals([])
    expect(t.effectiveRate).toBe(0)
    expect(t.totalNetIls).toBe(0)
  })

  it('applies what-if overrides to every batch', () => {
    const grants = sale()
    const s = { id: 'x', name: 'x', grants, overrides: { sellPrice: 200, usdRate: 4 } }
    expect(effectiveGrants(s).every((g) => g.sellPrice === 200 && g.usdRate === 4)).toBe(true)
    // original grants untouched
    expect(grants[0].sellPrice).toBe(121.4)
  })

  it('sums scenario totals', () => {
    const totals = [sale(), sale().slice(1)].map((g) => calculateTotals(g))
    const combined = sumTotals(totals)
    expect(combined.totalNetUsd).toBeCloseTo(totals.reduce((a, t) => a + t.totalNetUsd, 0), 6)
  })

  it('resolves the exchange rate: what-if > live > manual', () => {
    const live = makeGrant({ type: 'RSU', label: 'live', amount: 1, grantPrice: 1, sellPrice: 2 })
    const manual = makeGrant({ type: 'RSU', label: 'manual', amount: 1, grantPrice: 1, sellPrice: 2, usdRate: 3.1 })
    expect(live.liveRate).toBe(true)
    expect(manual.liveRate).toBe(false)
    const s = { id: 'x', name: 'x', grants: [live, manual], overrides: { sellPrice: null, usdRate: null } }
    expect(effectiveGrants(s, 3.38).map((g) => g.usdRate)).toEqual([3.38, 3.1])
    // no live rate available → stored fallback
    expect(effectiveGrants(s, null).map((g) => g.usdRate)).toEqual([live.usdRate, 3.1])
    // what-if wins over everything
    expect(effectiveGrants({ ...s, overrides: { sellPrice: null, usdRate: 4 } }, 3.38).map((g) => g.usdRate)).toEqual([4, 4])
  })
})

describe('scenarios', () => {
  it('the app starts with no scenarios', () => {
    expect(defaultScenarios()).toEqual([])
  })

  it('a new scenario has one empty RSU and one empty ESOP batch on the live rate', () => {
    const s = newScenario(1)
    expect(s.name).toBe('Scenario 1')
    expect(s.grants.map((g) => g.type)).toEqual(['RSU', 'ESOP'])
    expect(s.grants.every((g) => g.amount === 0 && g.grantPrice === 0 && g.sellPrice === 0 && g.liveRate)).toBe(true)
    expect(calculateTotals(s.grants).totalGross).toBe(0)
  })
})
