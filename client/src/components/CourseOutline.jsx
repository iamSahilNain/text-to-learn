import { useState } from 'react'
import { Link } from 'react-router-dom'
import { lessonState, lineStyle } from '../lib/courseShape'
import { CheckIcon } from './Icons'
import StripMap from './StripMap'

// The course beside the lesson. On wide screens it is a sticky column; on
// small ones it is the strip map with a button that opens the full list.
export default function CourseOutline({ course, courseHref, lessonHref, currentLessonId, position, total, completed }) {
  const [open, setOpen] = useState(false)

  return (
    // A scrolling box clips at its edges. The padding makes room for the bullets,
    // the current-lesson ring and focus outlines; the margin cancels it out.
    <div className="lg:sticky lg:top-[calc(var(--header-height)+2rem)] lg:-m-2 lg:max-h-[calc(100dvh-var(--header-height)-4rem)] lg:overflow-y-auto lg:p-2">
      <div className="lg:hidden">
        <StripMap modules={course.modules} completed={completed} currentLessonId={currentLessonId} />
        <div className="mt-2 flex items-center justify-between gap-4">
          <p className="text-sm font-semibold">
            Lesson {position} of {total}
          </p>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="course-outline"
            onClick={() => setOpen(!open)}
            className="text-link cursor-pointer py-2 text-sm"
          >
            {open ? 'Hide outline' : 'Show outline'}
          </button>
        </div>
      </div>

      <nav id="course-outline" aria-label="Course outline" className={`${open ? '' : 'max-lg:hidden'} max-lg:pt-4 max-lg:pb-8`}>
        <Link to={courseHref} className="text-lg leading-snug font-bold underline-offset-4 hover:underline">
          {course.title}
        </Link>
        {course.modules.map((courseModule, moduleIndex) => (
          <div key={courseModule._id} className="mt-6" style={lineStyle(moduleIndex)}>
            <p className="flex items-center gap-2.5 text-sm font-bold">
              <span aria-hidden="true" className="bullet -ml-1 scale-90" data-n={moduleIndex + 1} />
              {courseModule.title}
            </p>
            <ol className="track pt-1 text-[0.9375rem]">
              {courseModule.lessons.map((lesson) => {
                const current = lesson._id === currentLessonId
                const state = lessonState(lesson, { completed })
                return (
                  <li key={lesson._id} data-state={state}>
                    <Link
                      to={lessonHref(lesson)}
                      aria-current={current ? 'page' : undefined}
                      data-state={state}
                      data-current={current}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3.5 py-1.5 underline-offset-4 hover:underline ${current ? 'font-bold' : ''}`}
                    >
                      <span aria-hidden="true" className="station">
                        {state === 'done' && <CheckIcon size={12} strokeWidth={4} />}
                      </span>
                      <span className="min-w-0">
                        {lesson.title}
                        {state === 'done' && <span className="sr-only"> (completed)</span>}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </div>
        ))}
      </nav>
    </div>
  )
}
