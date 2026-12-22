import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchJson } from '../api'
import { isDemoMode } from '../appMode'
import AppShell from '../components/AppShell'
import ContinueCard from '../components/ContinueCard'
import { HowItWorks, SampleMap, TryAQuestion } from '../components/HomeSections'
import SampleBuild from '../components/SampleBuild'
import { DEMO_COURSE, demoCoursePath, demoLessonPath } from '../demo/demoData'
import { formatElapsed, useElapsedSeconds } from '../hooks/useElapsedSeconds'
import { useDocumentTitle } from '../useDocumentTitle'

const MAX_TOPIC_LENGTH = 200
const EXAMPLES = ['Rust ownership', 'How DNS works', "Bayes' theorem"]
const HEADLINE = 'text-[3.25rem] leading-[0.95] tracking-[-0.04em] sm:text-7xl xl:text-[5.5rem]'
const README_URL = 'https://github.com/iamSahilNain/text-to-learn#readme'

export default function Home() {
  useDocumentTitle('Text to Learn')
  return isDemoMode ? <DemoHome /> : <PrivateHome />
}

// What the public demo opens on: the product at work, then what it does.
function DemoHome() {
  return (
    <AppShell>
      <ContinueCard />
      <div className="grid items-end gap-x-12 gap-y-8 lg:grid-cols-[1fr_26rem]">
        <h1 className={HEADLINE}>Watch a course write itself.</h1>
        <div>
          <p className="max-w-lg text-lg text-muted sm:text-xl">
            Type a topic and get modules, lessons, code and quizzes, each on the page as soon as it is ready.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to={demoLessonPath(DEMO_COURSE.modules[0].lessons[0])} className="btn btn-primary">
              Read the first lesson
            </Link>
            <Link to={demoCoursePath()} className="btn">
              See the whole course
            </Link>
          </div>
        </div>
      </div>
      <div className="mt-10 sm:mt-14">
        <SampleBuild />
      </div>
      <p className="mt-4 text-sm text-muted">
        This public demo replays one prepared sample and calls no model. To create your own courses,{' '}
        <a href={README_URL} target="_blank" rel="noopener noreferrer" className="text-link">
          run the full app
        </a>
        .
      </p>
      <TryAQuestion />
      <HowItWorks />
    </AppShell>
  )
}

function PrivateHome() {
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  // The disabled attribute only takes effect after React commits the next
  // render, so a burst of Enter presses needs a synchronous guard too.
  const busyRef = useRef(false)
  const controllerRef = useRef(null)
  const activeRef = useRef(true)

  useEffect(() => {
    activeRef.current = true
    return () => {
      activeRef.current = false
      controllerRef.current?.abort()
      controllerRef.current = null
      busyRef.current = false
    }
  }, [])

  async function handleGenerate(event) {
    event.preventDefault()

    const trimmed = topic.trim()
    if (busyRef.current || !trimmed) return
    busyRef.current = true

    const controller = new AbortController()
    controllerRef.current = controller

    setLoading(true)
    setError('')

    try {
      const course = await fetchJson('/api/courses/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: trimmed }),
        signal: controller.signal,
      })
      if (!activeRef.current || controller.signal.aborted) return
      if (typeof course?._id !== 'string' || course._id.length === 0) {
        throw new Error('The server sent an unexpected course.')
      }
      navigate(`/course/${course._id}`)
    } catch (err) {
      if (err?.name === 'AbortError' || !activeRef.current) return
      setError(err?.message || 'Failed to generate course. Try again.')
    } finally {
      // Only the request that is still current may release the controls.
      if (controllerRef.current === controller) {
        controllerRef.current = null
        busyRef.current = false
        setLoading(false)
      }
    }
  }

  function handleCancel() {
    const controller = controllerRef.current
    controllerRef.current = null
    busyRef.current = false
    setLoading(false)
    controller?.abort()
  }

  return (
    <AppShell>
      <ContinueCard />
      <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[6fr_5fr]">
        <div className="lg:pt-6">
          <h1 className={HEADLINE}>Any topic, laid out as a course.</h1>
          <p className="mt-6 max-w-lg text-lg text-muted sm:text-xl">
            Type a topic and get modules and lesson titles first. Lessons are written when you ask for them.
          </p>
          <form className="mt-8" onSubmit={handleGenerate}>
            <label htmlFor="topic" className="block font-semibold">
              Topic
            </label>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <input
                id="topic"
                type="text"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                disabled={loading}
                maxLength={MAX_TOPIC_LENGTH}
                autoComplete="off"
                aria-describedby={error ? 'topic-error' : undefined}
                className="h-14 min-w-0 rounded-sign border-2 border-ink bg-canvas px-4 text-lg disabled:opacity-60 sm:flex-1"
              />
              <button type="submit" disabled={loading || topic.trim().length === 0} className="btn btn-primary min-h-14 px-6 text-base">
                {loading ? 'Creating outline…' : 'Create outline'}
              </button>
            </div>
            {error && (
              <p id="topic-error" role="alert" className="mt-3 font-semibold text-danger">
                {error}
              </p>
            )}
            <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
              Try
              {EXAMPLES.map((example) => (
                <button key={example} type="button" disabled={loading} onClick={() => setTopic(example)} className="text-link cursor-pointer py-1">
                  {example}
                </button>
              ))}
            </p>
          </form>
        </div>
        {loading ? <Planning topic={topic.trim()} onCancel={handleCancel} /> : <SampleMap />}
      </div>
      <TryAQuestion />
      <HowItWorks />
    </AppShell>
  )
}

// Shown in place of the sample while the outline request is running.
function Planning({ topic, onCancel }) {
  const seconds = useElapsedSeconds()
  return (
    <section aria-label="Creating outline" className="overflow-hidden rounded-sign bg-zone">
      <div className="sign flex items-center justify-between gap-4 rounded-b-none px-5 py-4 sm:px-7">
        <div className="min-w-0">
          <p role="status" className="text-sm text-sign-muted">
            Planning the route
          </p>
          <p className="text-xl leading-tight font-bold [overflow-wrap:anywhere]">{topic}</p>
        </div>
        <button type="button" onClick={onCancel} className="btn">
          Cancel
        </button>
      </div>
      <div className="px-5 py-7 sm:px-7">
        <ol aria-hidden="true" className="track" data-headless="true">
          {[64, 48, 56, 40, 60, 44].map((width, index) => (
            <li key={index} data-state="pending">
              <div data-state="pending" className="flex h-12 items-center gap-4">
                <span className="station" />
                <span className="skeleton h-4 bg-border" style={{ width: `${width}%`, animationDelay: `${index * 120}ms` }} />
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-5 text-sm text-muted">
          <span className="tabular-nums">{formatElapsed(seconds)}</span> · Asking the model for modules and lesson
          titles.
        </p>
      </div>
    </section>
  )
}
