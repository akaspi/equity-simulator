import type { GrantBatch } from './equityCalculator'

/**
 * "Simulate": fill only the missing (zero) fields of each batch with plausible
 * random numbers. Anything the user already entered is left untouched.
 *
 * All batches in one scenario represent the same sale, so they share one sell
 * price: an existing one if any batch has it, otherwise a random one.
 * Exchange rates are not touched — batches follow the live USD/ILS rate.
 */

export type Rng = () => number

const between = (rng: Rng, min: number, max: number) => min + rng() * (max - min)
const round2 = (n: number) => Math.round(n * 100) / 100
const roundTo = (n: number, step: number) => Math.max(step, Math.round(n / step) * step)

export function isMissing(g: GrantBatch): boolean {
  return g.amount <= 0 || g.grantPrice <= 0 || g.sellPrice <= 0
}

export function simulateMissing(grants: GrantBatch[], rng: Rng = Math.random): GrantBatch[] {
  if (!grants.some(isMissing)) return grants

  const knownSell = grants.find((g) => g.sellPrice > 0)?.sellPrice
  const knownGrants = grants.map((g) => g.grantPrice).filter((p) => p > 0)

  // A shared sell price that keeps every batch profitable.
  const maxGrant = knownGrants.length ? Math.max(...knownGrants) : 0
  let sellPrice = knownSell ?? 0
  if (!sellPrice) {
    const base = maxGrant || between(rng, 25, 160)
    sellPrice = round2(base * between(rng, 1.3, 2.6))
  }

  return grants.map((g) => {
    if (!isMissing(g)) return g
    const sell = g.sellPrice > 0 ? g.sellPrice : sellPrice
    // Grant price below the sell price (35%–80% of it), so the batch is in the money.
    const grantPrice = g.grantPrice > 0 ? g.grantPrice : round2(sell * between(rng, 0.35, 0.8))
    const amount =
      g.amount > 0 ? g.amount : g.type === 'RSU' ? roundTo(between(rng, 200, 5000), 10) : roundTo(between(rng, 100, 3000), 10)
    return { ...g, amount, grantPrice, sellPrice: sell }
  })
}
