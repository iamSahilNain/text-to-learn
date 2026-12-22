// Full-page error and not-found states: a line that stops at a buffer, what
// happened, and always at least one way on.
export function StatePanel({ title, detail, alert = false, children }) {
  return (
    <div className="mx-auto max-w-xl py-10 sm:py-20">
      <svg aria-hidden="true" width="220" height="32" viewBox="0 0 220 32" fill="none" strokeWidth="6">
        <path d="M0 16h196" stroke="var(--color-track)" strokeDasharray="6 5" />
        <path d="M0 16h70" stroke="var(--color-ink)" />
        <circle cx="70" cy="16" r="9" fill="var(--color-canvas)" stroke="var(--color-ink)" strokeWidth="5" />
        <path d="M199 2v28" stroke="var(--color-ink)" />
      </svg>
      <h1 className="mt-8 text-4xl">{title}</h1>
      {detail && (
        <p role={alert ? 'alert' : undefined} className="mt-3 text-lg text-muted">
          {detail}
        </p>
      )}
      <div className="mt-8 flex flex-wrap gap-3">{children}</div>
    </div>
  )
}

const ROW_WIDTHS = ['92%', '84%', '60%', '88%', '74%', '80%']

// A placeholder shaped like the page that is coming. The label stays readable,
// so the state is announced and not only drawn.
export function Loading({ label }) {
  return (
    <div className="max-w-2xl" aria-busy="true">
      <p role="status" className="font-semibold text-muted">
        {label}
      </p>
      <div aria-hidden="true" className="mt-6 space-y-4">
        <div className="skeleton h-12 w-3/5" />
        {ROW_WIDTHS.map((width, index) => (
          <div key={index} className="skeleton h-5" style={{ width }} />
        ))}
      </div>
    </div>
  )
}
