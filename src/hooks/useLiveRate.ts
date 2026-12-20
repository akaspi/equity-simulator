import { useCallback, useEffect, useState } from 'react'
import { cachedUsdIls, fetchUsdIls, FALLBACK_USD_ILS, type FxQuote } from '../utils/fxRate'

export type LiveRateStatus = 'loading' | 'live' | 'cached' | 'fallback'

export interface LiveRate {
  rate: number
  quote: FxQuote | null
  status: LiveRateStatus
  refresh: () => void
}

export function useLiveRate(): LiveRate {
  const [quote, setQuote] = useState<FxQuote | null>(() => cachedUsdIls())
  const [status, setStatus] = useState<LiveRateStatus>('loading')

  const refresh = useCallback(() => {
    setStatus('loading')
    fetchUsdIls()
      .then((q) => {
        setQuote(q)
        setStatus('live')
      })
      .catch(() => setStatus(cachedUsdIls() ? 'cached' : 'fallback'))
  }, [])

  useEffect(refresh, [refresh])

  return { rate: quote?.rate ?? FALLBACK_USD_ILS, quote, status, refresh }
}
