import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={cx(
        'rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-slate-800 dark:bg-slate-900/70',
        className,
      )}
    >
      {children}
    </section>
  )
}

export function CardHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'icon' }) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 disabled:opacity-40',
        size === 'sm' && 'h-8 px-2.5 text-xs',
        size === 'md' && 'h-9 px-3.5 text-sm',
        size === 'icon' && 'size-8',
        variant === 'primary' && 'bg-emerald-600 text-white enabled:hover:bg-emerald-700 dark:bg-emerald-500 dark:text-emerald-950 dark:enabled:hover:bg-emerald-400',
        variant === 'secondary' &&
          'border border-slate-200 bg-white text-slate-700 enabled:hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:enabled:hover:bg-slate-800',
        variant === 'ghost' && 'text-slate-500 enabled:hover:bg-slate-100 enabled:hover:text-slate-900 dark:text-slate-400 dark:enabled:hover:bg-slate-800 dark:enabled:hover:text-slate-100',
        variant === 'danger' && 'text-slate-500 enabled:hover:bg-rose-50 enabled:hover:text-rose-600 dark:text-slate-400 dark:enabled:hover:bg-rose-500/10 dark:enabled:hover:text-rose-400',
        className,
      )}
      {...rest}
    />
  )
}

/**
 * Numeric input that keeps a local text buffer so partially typed values
 * ("3.", "", "-") don't get clobbered while the user is typing. Commits a
 * number whenever the text parses, and snaps back to the real value on blur.
 */
export function NumberField({
  label,
  value,
  onChange,
  prefix,
  suffix,
  step,
  min = 0,
  hint,
  className,
  highlight,
  placeholder,
  emptyWhenZero,
}: {
  label: string
  value: number
  onChange: (n: number) => void
  prefix?: string
  suffix?: string
  step?: number
  min?: number
  hint?: ReactNode
  className?: string
  highlight?: boolean
  placeholder?: string
  /** Show a blank field (not "0") while the value is unset. */
  emptyWhenZero?: boolean
}) {
  const id = useId()
  const show = (n: number) => (emptyWhenZero && n === 0 ? '' : String(n))
  const [text, setText] = useState(() => show(value))
  const focused = useRef(false)

  useEffect(() => {
    if (!focused.current) setText(show(value))
  }, [value, emptyWhenZero])

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-[11px] font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
        {label}
      </label>
      <div
        className={cx(
          'flex h-9 items-center rounded-lg border bg-white px-2.5 transition-colors focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/20 dark:bg-slate-950/40',
          highlight ? 'border-amber-300 dark:border-amber-500/50' : 'border-slate-200 dark:border-slate-700',
        )}
      >
        {prefix && <span className="mr-1 text-sm text-slate-400">{prefix}</span>}
        <input
          id={id}
          inputMode="decimal"
          className="w-full min-w-0 bg-transparent text-sm text-slate-900 tabular-nums outline-none placeholder:text-slate-300 dark:text-slate-100 dark:placeholder:text-slate-600"
          value={text}
          placeholder={placeholder}
          step={step}
          onFocus={(e) => {
            focused.current = true
            e.currentTarget.select()
          }}
          onBlur={() => {
            focused.current = false
            setText(show(value))
          }}
          onChange={(e) => {
            const raw = e.target.value.replace(/,/g, '')
            setText(raw)
            const n = Number(raw)
            if (raw.trim() !== '' && Number.isFinite(n) && n >= min) onChange(n)
          }}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
            e.preventDefault()
            const s = step ?? 1
            const n = Math.max(min, parseFloat((value + (e.key === 'ArrowUp' ? s : -s)).toFixed(6)))
            onChange(n)
            setText(show(n))
          }}
        />
        {suffix && <span className="ml-1 text-sm text-slate-400">{suffix}</span>}
      </div>
      {hint && <div className="mt-1">{hint}</div>}
    </div>
  )
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { value: T; label: string }[]
  value: T | null
  onChange: (v: T) => void
  ariaLabel: string
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="inline-flex rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            'rounded px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors',
            value === o.value
              ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-600 dark:text-white'
              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Badge({ tone, children }: { tone: 'rsu' | 'esop' | 'neutral' | 'warn'; children: ReactNode }) {
  return (
    <span
      className={cx(
        'inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase',
        tone === 'rsu' && 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
        tone === 'esop' && 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
        tone === 'neutral' && 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
        tone === 'warn' && 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
      )}
    >
      {children}
    </span>
  )
}

/** Small dropdown menu, closes on outside click / Escape. */
export function Menu({ trigger, children }: { trigger: (open: boolean, toggle: () => void) => ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  return (
    <div ref={ref} className="relative">
      {trigger(open, () => setOpen((o) => !o))}
      {open && (
        <div
          role="menu"
          className="absolute right-0 z-30 mt-1.5 min-w-52 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}

export function MenuItem({ icon, children, onClick, tone }: { icon?: ReactNode; children: ReactNode; onClick: () => void; tone?: 'danger' }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cx(
        'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
        tone === 'danger'
          ? 'text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10'
          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
      )}
    >
      {icon && <span className="text-slate-400">{icon}</span>}
      {children}
    </button>
  )
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <div className="px-2.5 pt-2 pb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">{children}</div>
}
