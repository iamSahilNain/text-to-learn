import { useNavigate } from 'react-router-dom'

// How the last generation run ended. Nothing is shown before the first run,
// and a run in progress has its own sign (BuildSign).
export default function RunResult({ generation, onRetry }) {
  const navigate = useNavigate()
  const { status, summary, error } = generation

  if (status === 'complete') {
    return (
      <Notice tone="border-success">
        <p role="status" className="font-semibold">All {summary.totalLessons} lessons are ready.</p>
      </Notice>
    )
  }

  if (status === 'degraded') {
    const { readyLessons, degradedLessons, totalLessons } = summary
    return (
      <Notice tone="border-warning" action={<button type="button" onClick={onRetry} className="btn">Retry incomplete lessons</button>}>
        <p role="status">
          <strong>
            {readyLessons} of {totalLessons} lessons are ready.
          </strong>{' '}
          {degradedLessons === 1 ? '1 lesson contains' : `${degradedLessons} lessons contain`} fallback content.
        </p>
      </Notice>
    )
  }

  if (status === 'error') {
    return (
      <Notice
        tone="border-danger"
        action={
          error.retriable ? (
            <button type="button" onClick={onRetry} className="btn">Retry</button>
          ) : (
            <button type="button" onClick={() => navigate('/courses')} className="btn">Back to my courses</button>
          )
        }
      >
        <p role="alert" className="font-semibold">Generation stopped: {error.message}</p>
        <p className="text-muted">Lessons that were already written are saved.</p>
      </Notice>
    )
  }

  return null
}

export function Notice({ tone, action, children }) {
  return (
    <div className={`mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-l-6 bg-zone p-4 sm:px-6 ${tone}`}>
      <div className="min-w-0 flex-1 basis-64">{children}</div>
      {action}
    </div>
  )
}
