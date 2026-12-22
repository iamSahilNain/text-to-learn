import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DEMO_COURSE, demoCoursePath, demoLessonPath } from '../demo/demoData'
import { allLessons, lineStyle } from '../lib/courseShape'
import McqBlock from './McqBlock'
import RouteMap from './RouteMap'

const DOCS_URL = 'https://github.com/iamSahilNain/text-to-learn/blob/main/docs'

const LESSONS = allLessons(DEMO_COURSE.modules)
const QUIZ_LESSON = LESSONS.find((lesson) => lesson.slug === 'lists-and-stable-keys')
const QUIZ = QUIZ_LESSON.content.find((block) => block.type === 'mcq')

// The sample course itself, not an illustration of one.
export function SampleMap() {
  return (
    <section aria-label="Sample course map" className="overflow-hidden rounded-sign bg-zone">
      <div className="sign flex flex-wrap items-baseline justify-between gap-x-4 rounded-b-none px-5 py-4 sm:px-7">
        <h2 className="text-xl">
          <Link to={demoCoursePath()} className="underline-offset-4 hover:underline">
            {DEMO_COURSE.title}
          </Link>
        </h2>
        <p className="text-sm text-sign-muted">
          Sample course, {LESSONS.length} lessons
        </p>
      </div>
      <div className="px-5 py-7 sm:px-7">
        <RouteMap modules={DEMO_COURSE.modules} lessonHref={demoLessonPath} />
      </div>
    </section>
  )
}

export function TryAQuestion() {
  const [selected, setSelected] = useState(null)
  return (
    <section className="mt-20 grid items-start gap-x-16 gap-y-8 sm:mt-28 lg:grid-cols-[4fr_5fr]" style={lineStyle(0)}>
      <div>
        <h2 className="text-4xl sm:text-5xl">Lessons ask you something back.</h2>
        <p className="mt-5 max-w-md text-lg text-muted">
          Each one explains an idea, shows it in code, then checks that it landed. This question is from the sample
          course.
        </p>
        <Link to={demoLessonPath(QUIZ_LESSON)} className="text-link mt-6 inline-block">
          Read the lesson it comes from
        </Link>
      </div>
      <McqBlock block={QUIZ} selected={selected} onSelect={setSelected} />
    </section>
  )
}

const STEPS = [
  ['The outline comes first', 'One model call plans the modules and lesson titles, and the whole outline is saved in a single transaction.'],
  ['Modules arrive as they finish', 'Lessons are written in order. Each module is sent to the page over server-sent events once its lessons are saved.'],
  ['Weak output is never hidden', 'Every lesson is validated and repaired once. If it still fails, it is labelled as fallback and you can retry it.'],
]

export function HowItWorks() {
  return (
    <section className="mt-20 sm:mt-28">
      <h2 className="text-4xl sm:text-5xl">How a course gets written</h2>
      <ol className="mt-10 grid gap-y-8 lg:grid-cols-3">
        {STEPS.map(([title, detail]) => (
          <li key={title} className="how-step">
            <h3 className="text-xl">{title}</h3>
            <p className="mt-2 max-w-sm text-muted">{detail}</p>
          </li>
        ))}
      </ol>
      <p className="mt-10 flex flex-wrap gap-x-8 gap-y-3">
        <a href={`${DOCS_URL}/architecture.md`} target="_blank" rel="noopener noreferrer" className="text-link">
          Read the architecture
        </a>
        <a href={`${DOCS_URL}/verification.md`} target="_blank" rel="noopener noreferrer" className="text-link">
          See what is tested, and what is not
        </a>
      </p>
    </section>
  )
}
