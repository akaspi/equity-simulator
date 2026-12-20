import { calculateGrant, effectiveGrants, scenarioTotals, sumTotals, type Scenario, type Totals } from './equityCalculator'

const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d

function totalsJson(t: Totals) {
  return {
    totalGrossUsd: round(t.totalGross),
    incomeTaxUsd: round(t.incomeTax),
    capitalTaxUsd: round(t.capitalTax),
    feesUsd: round(t.fees),
    totalDeductionsUsd: round(t.totalDeductions),
    effectiveTaxRate: round(t.effectiveRate, 4),
    totalNetUsd: round(t.totalNetUsd),
    totalNetIls: round(t.totalNetIls),
  }
}

function scenarioJson(s: Scenario, live: number | null) {
  return {
    name: s.name,
    overrides: s.overrides,
    grants: effectiveGrants(s, live).map((g) => {
      const { id: _id, liveRate, ...inputs } = g
      const r = calculateGrant(g)
      return { inputs: { ...inputs, usdRateSource: s.overrides.usdRate !== null ? 'what-if' : liveRate ? 'live' : 'manual' }, results: Object.fromEntries(Object.entries(r).map(([k, v]) => [k, round(v)])) }
    }),
    totals: totalsJson(scenarioTotals(s, live)),
  }
}

const CSV_HEADER = [
  'Scenario', 'Batch', 'Type', 'Amount', 'Grant Price (USD)', 'Sell Price (USD)', 'USD/ILS',
  'Income Tax %', 'Capital Tax %', 'Fee %', 'Gross (USD)', 'Income Tax (USD)', 'Capital Tax (USD)',
  'Fees (USD)', 'Net (USD)', 'Net (ILS)',
]

const cell = (v: string | number) => {
  const s = String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function scenarioRows(s: Scenario, live: number | null): (string | number)[][] {
  const rows = effectiveGrants(s, live).map((g) => {
    const r = calculateGrant(g)
    return [
      s.name, g.label, g.type, g.amount, g.grantPrice, g.sellPrice, g.usdRate,
      round(g.incomeTaxRate * 100, 4), round(g.capitalTaxRate * 100, 4), round(g.feeRate * 100, 4),
      round(r.totalGross), round(r.incomeTax), round(r.capitalTax), round(r.fees), round(r.totalNetUsd), round(r.totalNetIls),
    ]
  })
  const t = scenarioTotals(s, live)
  rows.push(totalsRow(`${s.name} — Total`, t))
  return rows
}

function totalsRow(label: string, t: Totals): (string | number)[] {
  return [label, '', '', t.units, '', '', '', '', '', '', round(t.totalGross), round(t.incomeTax), round(t.capitalTax), round(t.fees), round(t.totalNetUsd), round(t.totalNetIls)]
}

const toCsv = (rows: (string | number)[][]) => [CSV_HEADER, ...rows].map((r) => r.map(cell).join(',')).join('\n')

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'scenario'
const stamp = () => new Date().toISOString().slice(0, 10)

export function exportScenario(s: Scenario, format: 'json' | 'csv', live: number | null) {
  const name = `equity-${slug(s.name)}-${stamp()}`
  if (format === 'json') download(`${name}.json`, JSON.stringify(scenarioJson(s, live), null, 2), 'application/json')
  // BOM so Excel opens UTF-8 (₪, Hebrew labels) correctly.
  else download(`${name}.csv`, '﻿' + toCsv(scenarioRows(s, live)), 'text/csv;charset=utf-8')
}

export function exportSummary(scenarios: Scenario[], format: 'json' | 'csv', live: number | null) {
  const name = `equity-summary-${stamp()}`
  const combined = sumTotals(scenarios.map((s) => scenarioTotals(s, live)))
  if (format === 'json') {
    const data = { exportedAt: new Date().toISOString(), liveUsdIls: live, scenarios: scenarios.map((s) => scenarioJson(s, live)), combined: totalsJson(combined) }
    download(`${name}.json`, JSON.stringify(data, null, 2), 'application/json')
  } else {
    const rows = scenarios.flatMap((s) => scenarioRows(s, live))
    rows.push(totalsRow('Combined Total', combined))
    download(`${name}.csv`, '﻿' + toCsv(rows), 'text/csv;charset=utf-8')
  }
}
