import { describe, expect, it } from 'vitest'
import { blankGrant, makeGrant } from '../data/presets'
import { calculateGrant } from './equityCalculator'
import { isMissing, simulateMissing } from './simulate'

/** Deterministic pseudo-random sequence so tests are repeatable. */
function seeded(seed = 42) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

describe('simulateMissing', () => {
  it('fills every empty field with an in-the-money batch', () => {
    for (let seed = 1; seed < 200; seed++) {
      const out = simulateMissing([blankGrant('RSU', 'RSU'), blankGrant('ESOP', 'ESOP')], seeded(seed))
      expect(out.some(isMissing)).toBe(false)
      for (const g of out) {
        expect(g.sellPrice).toBeGreaterThan(g.grantPrice)
        expect(g.amount % 10).toBe(0)
        expect(calculateGrant(g).totalNetUsd).toBeGreaterThan(0)
      }
      // one sale → one sell price
      expect(out[0].sellPrice).toBe(out[1].sellPrice)
    }
  })

  it('never overwrites values the user entered', () => {
    const partial = { ...blankGrant('RSU', 'RSU'), amount: 777, liveRate: false, usdRate: 3.1 }
    const [g] = simulateMissing([partial], seeded())
    expect(g.amount).toBe(777)
    expect(g.liveRate).toBe(false)
    expect(g.usdRate).toBe(3.1)
    expect(g.grantPrice).toBeGreaterThan(0)
  })

  it('reuses an existing sell price for the other batches', () => {
    const filled = makeGrant({ type: 'RSU', label: 'RSU', amount: 100, grantPrice: 40, sellPrice: 95.5 })
    const out = simulateMissing([filled, blankGrant('ESOP', 'ESOP')], seeded())
    expect(out[0]).toBe(filled)
    expect(out[1].sellPrice).toBe(95.5)
    expect(out[1].grantPrice).toBeLessThan(95.5)
  })

  it('is a no-op when nothing is missing', () => {
    const grants = [makeGrant({ type: 'ESOP', label: 'E', amount: 10, grantPrice: 1, sellPrice: 2 })]
    expect(simulateMissing(grants)).toBe(grants)
  })
})
