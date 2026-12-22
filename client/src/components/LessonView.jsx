import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { lineStyle, locateLesson, readingMinutes } from '../lib/courseShape'
import { rememberLesson, setCompleted, useProgress } from '../lib/progress'
import CourseOutline from './CourseOutline'
import { ArrowRightIcon, CheckIcon } from './Icons'

/**
 * The reading page around a lesson body, shared by LessonPage and the demo.
 *
 * `course` may be null: the private page shows the lesson at once and adds the
 * outline and next/previous links when the course arrives. If the course
 * cannot be loaded the lesson still works, with a link back.
 */
export default function LessonView({ lesson, course, courseHref, lessonHref, children }) {
  const { completed } = useProgress()
  const place = course ? locateLesson(course.modules, lesson._id) : null
  const done = Boolean(completed[lesson._id])
  const written = lesson.generationStatus === 'ready'
  const href = lessonHref(lesson)
  const courseTitle = course?.title

  // Lets the home page offer "pick up where you left off".
  useEffect(() => {
    rememberLesson({ href, title: lesson.title, courseTitle })
  }, [href, lesson.title, courseTitle])

  return (
    <div style={lineStyle(place?.moduleIndex ?? 0)} className="grid gap-x-16 gap-y-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
      {written && <div aria-hidden="true" className="reading-bar" />}

      <aside className="min-w-0">
        {place ? (
          <CourseOutline
            course={course}
            courseHref={courseHref}
            lessonHref={lessonHref}
            currentLessonId={lesson._id}
            position={place.position}
            total={place.total}
            completed={completed}
          />
        ) : (
          <Link to={courseHref} className="text-link">
            {courseHref === '/courses' ? 'Back to courses' : 'Back to course'}
          </Link>
        )}
      </aside>

      <article className="max-w-[44rem] min-w-0">
        {place && (
          <p className="flex items-center gap-2.5 font-semibold">
            <span aria-hidden="true" className="bullet" data-n={place.moduleIndex + 1} />
            {place.moduleTitle}
          </p>
        )}
        <h1 className="mt-4 text-4xl leading-[1.05] sm:text-6xl">{lesson.title}</h1>
        {written && (
          <p className="mt-4 text-muted">
            {place && `Lesson ${place.position} of ${place.total} · `}About {readingMinutes(lesson)} min to read
          </p>
        )}

        <div className="mt-10">{children}</div>

        {written && (
          <div className="mt-14 flex flex-wrap items-center gap-4">
            <button type="button" aria-pressed={done} onClick={() => setCompleted(lesson._id, !done)} className={`btn ${done ? '' : 'btn-primary'}`}>
              {done && <CheckIcon strokeWidth={3} />}
              {done ? 'Completed' : 'Mark as completed'}
            </button>
          </div>
        )}

        {place && (
          <nav aria-label="Lesson navigation" className="mt-8 grid gap-3 sm:grid-cols-[2fr_3fr]">
            {place.previous ? (
              <Link to={lessonHref(place.previous)} className="group rounded-sign bg-zone p-5">
                <span className="block text-sm text-muted">Previous</span>
                <span className="mt-1 block font-bold group-hover:underline">{place.previous.title}</span>
              </Link>
            ) : (
              <span aria-hidden="true" className="max-sm:hidden" />
            )}
            {place.next ? (
              <NextStop course={course} lesson={place.next} to={lessonHref(place.next)} />
            ) : (
              <Link to={courseHref} className="sign group p-5">
                <span className="block text-sm text-sign-muted">End of the line</span>
                <span className="mt-1 block text-xl font-bold group-hover:underline">Back to {course.title}</span>
              </Link>
            )}
          </nav>
        )}
      </article>
    </div>
  )
}

function NextStop({ course, lesson, to }) {
  const { moduleIndex } = locateLesson(course.modules, lesson._id)
  return (
    <Link to={to} className="sign group flex items-center justify-between gap-4 p-5">
      <span className="min-w-0">
        <span className="block text-sm text-sign-muted">
          Next stop{lesson.generationStatus === 'pending' && ', not written yet'}
        </span>
        <span className="mt-1.5 flex items-center gap-3 text-xl leading-tight font-bold group-hover:underline">
          <span aria-hidden="true" className="bullet" style={lineStyle(moduleIndex)} data-n={moduleIndex + 1} />
          {lesson.title}
        </span>
      </span>
      <ArrowRightIcon size={24} strokeWidth={3} className="flex-none transition-transform group-hover:translate-x-1" />
    </Link>
  )
}
