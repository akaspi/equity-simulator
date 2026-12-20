/**
 * Live USD → ILS exchange rate.
 *
 * Tries two free, key-less, CORS-enabled sources in order and caches the last
 * good answer in localStorage so the app still has a sensible rate offline.
 */

export interface FxQuote {
  rate: number
  /** Date the provider says the rate is for (YYYY-MM-DD). */
  asOf: string
  source: string
  /** When we fetched it (epoch ms). */
  fetchedAt: number
}

const CACHE_KEY = 'equity-sim:fx:usd-ils'
/** Used only if we have never successfully fetched a rate. */
export const FALLBACK_USD_ILS = 3.6

async function getJson(url: string, ms = 6000): Promise<unknown> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), ms)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(t)
  }
}

const valid = (r: unknown): r is number => typeof r === 'number' && Number.isFinite(r) && r > 1 && r < 10

const SOURCES: { name: string; load: () => Promise<Omit<FxQuote, 'fetchedAt'>> }[] = [
  {
    name: 'Frankfurter (ECB)',
    load: async () => {
      const d = (await getJson('https://api.frankfurter.dev/v1/latest?base=USD&symbols=ILS')) as { date?: string; rates?: { ILS?: number } }
      if (!valid(d.rates?.ILS)) throw new Error('bad payload')
      return { rate: d.rates.ILS, asOf: d.date ?? '', source: 'Frankfurter (ECB)' }
    },
  },
  {
    name: 'ExchangeRate-API',
    load: async () => {
      const d = (await getJson('https://open.er-api.com/v6/latest/USD')) as { time_last_update_unix?: number; rates?: { ILS?: number } }
      if (!valid(d.rates?.ILS)) throw new Error('bad payload')
      const asOf = d.time_last_update_unix ? new Date(d.time_last_update_unix * 1000).toISOString().slice(0, 10) : ''
      return { rate: d.rates.ILS, asOf, source: 'ExchangeRate-API' }
    },
  },
]

export async function fetchUsdIls(): Promise<FxQuote> {
  let lastErr: unknown
  for (const s of SOURCES) {
    try {
      const q = { ...(await s.load()), fetchedAt: Date.now() }
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(q))
      } catch {
        /* ignore */
      }
      return q
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('All exchange-rate sources failed')
}

export function cachedUsdIls(): FxQuote | null {
  try {
    const q = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as FxQuote | null
    return q && valid(q.rate) ? q : null
  } catch {
    return null
  }
}
