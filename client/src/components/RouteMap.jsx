import { Link } from 'react-router-dom'
import { lessonState, lineStyle } from '../lib/courseShape'

// Pixel geometry of the map. Each module runs straight down through its
// lessons, then turns 45 degrees and carries on as the next module's line.
const LEFT = 18
const HEAD_TO_STOP = 52
const STOP_GAP = 44
const TURN = 44
const LEAD = 22

function layOut(modules) {
  const lines = []
  let x = LEFT
  let y = 18
  for (const [index, courseModule] of modules.entries()) {
    const from = lines.at(-1)
    if (from) {
      y = from.endY + LEAD + TURN + LEAD
      x += TURN
    }
    const stops = courseModule.lessons.map((lesson, i) => ({ lesson, y: y + HEAD_TO_STOP + i * STOP_GAP }))
    const endY = stops.at(-1).y
    const approach = from ? `M${from.x} ${from.endY} v${LEAD} l${TURN} ${TURN}` : `M${x} ${y}`
    lines.push({ courseModule, index, x, y, stops, endY, path: `${approach} V${endY}` })
  }
  return { lines, height: y + HEAD_TO_STOP + (modules.at(-1).lessons.length - 1) * STOP_GAP + 18 }
}

const isWritten = (courseModule) => courseModule.lessons.every((lesson) => lesson.generationStatus !== 'pending')

// A course drawn as a route, stop by stop. Every stop opens its lesson. The
// whole route is dashed track until its modules are written; a line is drawn
// over the track when its module is.
export default function RouteMap({ modules, lessonHref, writingModuleId, freshModuleIds = [] }) {
  const { lines, height } = layOut(modules)

  return (
    <div className="relative" style={{ height }}>
      <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible" fill="none" strokeLinejoin="round">
        {/* Reversed, so an earlier line is drawn over the start of the next. */}
        {lines.toReversed().map(({ courseModule, index, path }) =>
          isWritten(courseModule) ? (
            <path
              key={courseModule._id}
              d={path}
              pathLength="1"
              stroke="var(--line)"
              strokeWidth="8"
              className="draw-line"
              // A module that just arrived draws at once; a finished course
              // draws its lines one after another.
              style={{ ...lineStyle(index), '--i': freshModuleIds.includes(courseModule._id) ? 0 : index }}
            />
          ) : (
            <path key={`${courseModule._id}-track`} d={path} stroke="var(--color-track)" strokeWidth="6" strokeDasharray="5 5" />
          ),
        )}
      </svg>

      {lines.map(({ courseModule, index, x, y, stops }) => (
        <section
          key={courseModule._id}
          style={lineStyle(index)}
          data-fresh={freshModuleIds.includes(courseModule._id)}
        >
          <h3 className="absolute flex items-center gap-3 text-lg whitespace-nowrap" style={{ left: x - 16, top: y - 16 }}>
            <span aria-hidden="true" className="bullet size-8" data-n={index + 1} />
            {courseModule.title}
          </h3>
          <ul>
            {stops.map(({ lesson, y: stopY }, i) => {
              const state = lessonState(lesson, { writing: courseModule._id === writingModuleId })
              return (
                <li key={lesson._id} className="absolute" style={{ left: x - 10, top: stopY - 16, '--i': i }}>
                  <Link
                    to={lessonHref(lesson)}
                    data-state={state}
                    className={`flex h-8 items-center gap-4 font-medium whitespace-nowrap underline-offset-4 transition-colors duration-300 hover:underline ${
                      state === 'ready' ? '' : 'text-muted'
                    }`}
                  >
                    <span aria-hidden="true" className="station" />
                    {lesson.title}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
