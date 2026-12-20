# Equity Simulator · Section 102

A single-page app for estimating net proceeds from selling **RSUs** and **ESOP options** under Israel's **Section 102 capital gains track**.

- Live **USD/ILS rate** fetched on load (Frankfurter/ECB, falling back to ExchangeRate-API, then the last cached rate)
- Starts with no scenarios: create one (one empty RSU + one empty ESOP batch) or **Try an example**
- **Simulate** fills any empty fields with realistic random numbers (one shared sell price per sale, always in the money); it never overwrites what you typed
- **What-if** sliders for sell price and exchange rate across a whole scenario
- Add, duplicate, edit and delete RSU/ESOP batches; editable income tax %, capital gains % (28% / 30% presets) and broker fee %
- Breakdown of gross → net, taxes and fees
- Edits auto-save in your browser (`localStorage`); export a scenario to CSV or JSON
- Light and dark mode, responsive down to phone width

> Results are estimates, not tax advice.
>
> The *All sales summary* tab is turned off for now. Its code is still in `src/components/SummaryView.tsx` (and `exportSummary` in `src/utils/export.ts`); bringing it back means re-adding the tab in `src/App.tsx`.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # calculation engine tests
npm run build      # production build → dist/
```

## Deploy (GitHub Pages)

Each push to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes `dist/`.

One-time setup: in the GitHub repo go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.

`vite.config.ts` uses `base: './'`, so the site works under any repo path.

## How the numbers are calculated

All math lives in `src/utils/equityCalculator.ts` (pure functions, unit-tested).

| | RSU | ESOP |
|---|---|---|
| Gross | `amount × sellPrice` | `max(0, amount × (sellPrice − grantPrice))` |
| Income tax | `amount × grantPrice × incomeTaxRate` | 0 |
| Capital gains tax | `max(0, gross − grantValue) × capitalTaxRate` | `gross × capitalTaxRate` |
| Fees | `gross × feeRate` | `gross × feeRate` |
| Net (ILS) | `net USD × usdRate` | `net USD × usdRate` |

**Exchange rate precedence** for each batch: What-if override → live rate (if the batch follows it) → the batch's manually entered rate.

## Where things are

| Change… | Edit |
|---|---|
| New-scenario batches / naming | `src/data/presets.ts` |
| Simulate ranges (prices, share counts) | `src/utils/simulate.ts` |
| Default tax & fee rates | `DEFAULT_RATES` in `src/utils/equityCalculator.ts` |
| Exchange-rate sources | `src/utils/fxRate.ts` |
| Colors of chart series | `src/components/colors.ts` |
| CSV / JSON export format | `src/utils/export.ts` |

Saved data uses the key `equity-sim:state:v3`. If you change the data shape in a breaking way, bump the key (old saves are then ignored).
