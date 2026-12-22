import { Link } from 'react-router-dom'
import { lessonState, lineStyle, moduleBadge } from '../lib/courseShape'
import { CheckIcon } from './Icons'

// The lesson label reports the stored status, never the content length.
const LESSON_LABEL = {
  pending: { text: 'Not generated', tone: 'text-muted' },
  writing: { text: 'Not generated', tone: 'text-muted' },
  ready: { text: 'Ready', tone: 'text-muted' },
  done: { text: 'Completed', tone: 'font-semibold' },
  degraded: { text: 'Fallback — retry available', tone: 'text-warning' },
}

// Every module as its own line, every lesson as a station you can open.
// Shared by the private course page and the demo.
export default function CourseMap({ modules, lessonHref, completed = {}, writingModuleId, freshModuleIds = [] }) {
  return (
    <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-2">
      {modules.map((courseModule, moduleIndex) => {
        const badge = moduleBadge(courseModule)
        const writing = courseModule._id === writingModuleId
        return (
          <section key={courseModule._id} style={lineStyle(moduleIndex)}>
            <h2 className="flex items-start gap-3 text-2xl">
              <span aria-hidden="true" className="bullet -ml-1" data-n={moduleIndex + 1} />
              <span className="min-w-0">
                <span className="sr-only">Module {moduleIndex + 1}:</span> <span>{courseModule.title}</span>
                {badge && <span className={`block pt-1 text-sm font-medium tracking-normal ${badge.tone}`}>{badge.text}</span>}
              </span>
            </h2>
            <ol className="track pt-2" data-fresh={freshModuleIds.includes(courseModule._id)}>
              {courseModule.lessons.map((lesson, lessonIndex) => {
                const state = lessonState(lesson, { completed, writing })
                const label = LESSON_LABEL[state]
                return (
                  <li key={lesson._id} data-state={state} style={{ '--i': lessonIndex }}>
                    <Link
                      to={lessonHref(lesson)}
                      data-state={state}
                      className="group flex items-center gap-4 py-3 pr-2 hover:bg-zone"
                    >
                      <span aria-hidden="true" className="station">
                        {state === 'done' && <CheckIcon size={12} strokeWidth={4} />}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
                        <span className="text-lg leading-snug font-semibold underline-offset-4 group-hover:underline">
                          {lesson.title}
                        </span>
                        <span className={`text-sm ${label.tone}`}>{label.text}</span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
