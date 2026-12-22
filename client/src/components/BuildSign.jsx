import { useEffect, useRef } from 'react'
import { formatElapsed, useElapsedSeconds } from '../hooks/useElapsedSeconds'
import { lineStyle } from '../lib/courseShape'
import StripMap from './StripMap'

// The live view of a course being written. It stays under the header while the
// page scrolls, so arriving modules can be read without losing the controls.
//
// The server works through modules in order and sends each one when all of its
// lessons are saved, so the module after the last one received is the one
// being written. Nothing finer than that is known, and nothing finer is shown.
export default function BuildSign({ modules, receivedModuleIds, heading = 'Now writing', note, onCancel }) {
  const seconds = useElapsedSeconds()
  const signRef = useRef(null)
  const currentIndex = receivedModuleIds.length
  const current = modules[currentIndex]

  // The button that started the run has just disappeared; keep keyboard focus
  // next to the control that replaces it.
  useEffect(() => signRef.current?.focus({ preventScroll: true }), [])

  return (
    <section
      ref={signRef}
      tabIndex={-1}
      aria-label="Course generation"
      className="sign sticky top-[calc(var(--header-height)+0.5rem)] z-10 my-8 p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-56">
          <p className="text-sm text-sign-muted">
            {heading} · <span className="tabular-nums">{formatElapsed(seconds)}</span>
          </p>
          <p className="mt-1.5 flex items-center gap-3 text-xl leading-tight font-bold sm:text-2xl">
            {current && (
              <span aria-hidden="true" className="bullet" style={lineStyle(currentIndex)} data-n={currentIndex + 1} />
            )}
            <span className="min-w-0">{current ? current.title : 'Finishing up'}</span>
          </p>
        </div>
        <button type="button" onClick={onCancel} className="btn">
          Cancel generation
        </button>
      </div>
      <div className="mt-4">
        <StripMap modules={modules} writingModuleId={current?._id} freshModuleIds={receivedModuleIds} />
      </div>
      <p role="status" className="mt-3 text-sm text-sign-muted">
        Processed {receivedModuleIds.length} of {modules.length} modules…
      </p>
      {note && <p className="mt-1 text-sm text-sign-muted">{note}</p>}
    </section>
  )
}
