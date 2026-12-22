import { allLessons, countByStatus, countCompleted } from '../lib/courseShape'
import StripMap from './StripMap'

// Two different facts, never merged into one percentage: how much of the
// course has been written, and how much of it this reader has finished.
export default function CourseProgress({ modules, completed }) {
  const lessons = allLessons(modules)
  const { total, ready, degraded } = countByStatus(lessons)
  const done = countCompleted(lessons, completed)

  return (
    <section aria-label="Course progress" className="my-8 rounded-sign bg-zone p-4 sm:p-6">
      <StripMap modules={modules} completed={completed} />
      <div className="mt-3 flex flex-wrap justify-between gap-x-6 gap-y-1 font-semibold">
        <p>
          {total === 0 ? 'No lessons yet' : `${ready} of ${total} lessons ready`}
          {degraded > 0 && <span className="text-warning">{` · ${degraded} need${degraded === 1 ? 's' : ''} retry`}</span>}
        </p>
        {done > 0 && (
          <p>
            {done} of {total} completed
          </p>
        )}
      </div>
    </section>
  )
}
