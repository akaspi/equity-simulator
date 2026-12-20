const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const ils0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const int = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export const fmtUsd = (n: number, decimals: 0 | 2 = 0) => (decimals === 2 ? usd2 : usd0).format(n)
export const fmtIls = (n: number) => `₪${ils0.format(n)}`
export const fmtInt = (n: number) => int.format(n)
export const fmtPct = (fraction: number, digits = 1) => `${(fraction * 100).toFixed(digits)}%`
export const fmtCompactUsd = (n: number) => `$${compact.format(n)}`

/** Fraction → percent number without float noise (0.07 * 100 = 7.000000000000001). */
export const toPercent = (fraction: number) => parseFloat((fraction * 100).toFixed(6))
export const fromPercent = (pct: number) => parseFloat((pct / 100).toFixed(8))
