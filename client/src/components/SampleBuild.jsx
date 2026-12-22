import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { DEMO_COURSE, demoCoursePath, demoLessonPath } from '../demo/demoData'
import { useSampleReplay } from '../hooks/useSampleReplay'
import { lineStyle } from '../lib/courseShape'
import LessonBlock from './LessonBlock'
import RouteMap from './RouteMap'

const SOURCE_URL = 'https://github.com/iamSahilNain/text-to-learn/blob/main/client/src'

// Plays by itself only when it can wait until it is on screen, and never for
// someone who asked for less motion. They see the finished course and a button.
function canAutoplay() {
  return 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// The home page of the public demo: the sample course being built, seen from
// three sides at once. The map, the lesson and the event log are all drawn
// from the same reducer state.
export default function SampleBuild() {
  const [autoplay] = useState(canAutoplay)
  const { shown, generation, generating, writingModuleId, replay, stop } = useSampleReplay(DEMO_COURSE, {
    startEmpty: autoplay,
  })
  const panelRef = useRef(null)

  useEffect(() => {
    if (!autoplay) return undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        replay()
      },
      { threshold: 0.2 },
    )
    observer.observe(panelRef.current)
    return () => observer.disconnect()
  }, [autoplay, replay])

  const received = generation.receivedModuleIds
  // The newest module on the page, or the first one when nothing is playing.
  const written = shown.modules.filter((entry) => entry.lessons.every((lesson) => lesson.generationStatus === 'ready'))
  const latest = received.length > 0 ? written.at(-1) : written[0]

  return (
    <section ref={panelRef} aria-label="Sample course build" className="overflow-hidden rounded-sign border-2 border-sign">
      <div className="sign flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-none px-5 py-4 sm:px-7">
        <div>
          <h2 className="text-xl">
            <Link to={demoCoursePath()} className="underline-offset-4 hover:underline">
              {DEMO_COURSE.title}
            </Link>
          </h2>
          <p className="text-sm text-sign-muted">
            {generating
              ? `Replaying the sample: ${received.length} of ${shown.modules.length} modules`
              : 'Prepared sample course'}
          </p>
        </div>
        {/* One button that changes its label, so it keeps keyboard focus. */}
        <button type="button" onClick={generating ? stop : replay} className="btn">
          {generating ? 'Skip to the end' : 'Replay the build'}
        </button>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[21rem_minmax(0,1fr)] xl:grid-cols-[21rem_minmax(0,1fr)_17.5rem]">
        <div className="bg-zone px-5 py-7 sm:px-7">
          <RouteMap
            modules={shown.modules}
            lessonHref={demoLessonPath}
            writingModuleId={writingModuleId}
            freshModuleIds={received}
          />
        </div>
        {/* Tall enough for either lesson, so nothing below moves between them. */}
        <div className="min-h-[36.5rem] p-5 sm:p-7">
          {latest ? (
            <LessonPreview key={latest._id} lesson={latest.lessons[0]} moduleIndex={shown.modules.indexOf(latest)} />
          ) : (
            <PreviewSkeleton />
          )}
        </div>
        <EventLog modules={shown.modules} generation={generation} generating={generating} />
      </div>
    </section>
  )
}

function LessonPreview({ lesson, moduleIndex }) {
  const paragraph = lesson.content.find((block) => block.type === 'paragraph')
  const code = lesson.content.find((block) => block.type === 'code')

  return (
    <article className="arrive-lesson" style={lineStyle(moduleIndex)}>
      <h3 className="text-3xl">{lesson.title}</h3>
      <div className="mt-4 space-y-5 [&_.prose-lesson]:line-clamp-5 [&_.prose-lesson]:text-[1.0625rem] [&_.prose-lesson]:leading-relaxed">
        <LessonBlock block={paragraph} />
        <LessonBlock block={code} />
      </div>
      <Link to={demoLessonPath(lesson)} className="text-link mt-5 inline-block">
        Read the whole lesson
      </Link>
    </article>
  )
}

function PreviewSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-4">
      <div className="skeleton h-9 w-3/5" />
      <div className="skeleton mt-6 h-5 w-full" />
      <div className="skeleton h-5 w-11/12" />
      <div className="skeleton h-5 w-4/5" />
      <div className="skeleton h-44 w-full" />
    </div>
  )
}

// The records the page has received, shortened to the fields that matter here.
function EventLog({ modules, generation, generating }) {
  const { receivedModuleIds, summary } = generation
  const records = receivedModuleIds.map((id) => {
    const { title, lessons } = modules.find((entry) => entry._id === id)
    return { id, event: 'module', lines: [`"title": "${title}"`, `"lessons": [${lessons.length} lessons]`] }
  })
  if (summary) {
    records.push({
      id: 'done',
      event: 'done',
      lines: [`"status": "${summary.status}"`, `"readyLessons": ${summary.readyLessons}`],
    })
  }

  return (
    <div className="sign flex flex-col rounded-none p-5 sm:p-6 lg:col-span-2 xl:col-span-1">
      <h3 className="text-base tracking-normal">The event stream</h3>
      <ol className="mt-3 space-y-4 font-mono text-[0.8125rem] leading-relaxed">
        {records.map((record) => (
          <li key={record.id} className="arrive-lesson">
            <span className="text-code-keyword">event:</span> {record.event}
            <br />
            <span className="text-code-keyword">data:</span> {'{'}
            {record.lines.map((line) => (
              <span key={line} className="block pl-4 text-code-string">
                {line}
              </span>
            ))}
            {'}'}
          </li>
        ))}
        {generating && <li className="text-sign-muted">waiting for the next event…</li>}
        {!generating && records.length === 0 && (
          <li className="text-sign-muted">Replay the build to see each event arrive.</li>
        )}
      </ol>
      <p className="mt-6 text-sm text-sign-muted xl:mt-auto xl:pt-6">
        Read by{' '}
        <SourceLink file="sse.js" /> and applied by <SourceLink file="generationReducer.js" />, the same code a live
        build uses.
      </p>
    </div>
  )
}

function SourceLink({ file }) {
  return (
    <a
      href={`${SOURCE_URL}/${file}`}
      target="_blank"
      rel="noopener noreferrer"
      className="font-mono text-on-sign underline underline-offset-4"
    >
      {file}
    </a>
  )
}
