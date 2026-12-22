import { useEffect, useReducer, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { API_URL, fetchJson, invalidResponse, isValidCourse } from '../api'
import { generationReducer, initialGenerationState } from '../generationReducer'
import { useCourseRun } from '../hooks/useCourseRun'
import { exportFromServer, usePdfExport } from '../hooks/usePdfExport'
import { allLessons, countByStatus, countCompleted, nextUnread } from '../lib/courseShape'
import { useProgress } from '../lib/progress'
import AppShell from '../components/AppShell'
import BuildSign from '../components/BuildSign'
import CourseHeader from '../components/CourseHeader'
import CourseMap from '../components/CourseMap'
import CourseProgress from '../components/CourseProgress'
import RunResult, { Notice } from '../components/RunResult'
import { Loading, StatePanel } from '../components/StatePanel'
import { useDocumentTitle } from '../useDocumentTitle'

const lessonHref = (lesson) => `/lesson/${lesson._id}`

export default function CoursePage() {
  const { courseId } = useParams()
  const [state, dispatch] = useReducer(generationReducer, initialGenerationState)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const { completed } = useProgress()

  const { course, loadStatus, loadError, generation } = state
  const run = useCourseRun({ courseId, course, dispatch })
  const pdf = usePdfExport(() => exportFromServer(course, courseId))

  useDocumentTitle(course ? `${course.title} | Text to Learn` : 'Text to Learn')

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    fetchJson(`/api/courses/${courseId}`, { signal: controller.signal })
      .then((data) => {
        if (!active) return
        if (!isValidCourse(data)) throw invalidResponse('course')
        dispatch({ type: 'LOAD_SUCCESS', course: data })
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return
        dispatch({ type: 'LOAD_FAILURE', status: err?.status, error: err?.message || 'Failed to load course.' })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [courseId, loadAttempt])

  function retryLoad() {
    dispatch({ type: 'LOAD_START' })
    setLoadAttempt((attempt) => attempt + 1)
  }

  function generate() {
    run.start((signal) =>
      fetch(`${API_URL}/api/courses/${courseId}/generate-content`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Ready lessons are reused; degraded and pending ones are retried.
        body: JSON.stringify({ force: false }),
        signal,
      }),
    )
  }

  if (loadStatus === 'loading') return <AppShell><Loading label="Loading course..." /></AppShell>

  if (loadStatus === 'not-found') return (
    <AppShell>
      <StatePanel title="Course not found" detail="It may have been removed, or the link may be incomplete.">
        <Link to="/courses" className="btn btn-primary">See my courses</Link>
        <Link to="/" className="btn">Create a course</Link>
      </StatePanel>
    </AppShell>
  )

  if (loadStatus === 'error') return (
    <AppShell>
      <StatePanel title="This page did not load" detail={loadError} alert>
        <button type="button" onClick={retryLoad} className="btn btn-primary">Retry</button>
        <Link to="/courses" className="btn">See my courses</Link>
      </StatePanel>
    </AppShell>
  )

  const generating = generation.status === 'generating'
  const lessons = allLessons(course.modules)
  const { ready, pending, degraded } = countByStatus(lessons)
  const next = nextUnread(course.modules, completed)
  // Once a run has ended badly, its own notice carries the retry.
  const canGenerate = generation.status === 'idle' && pending + degraded > 0

  return (
    <AppShell>
      <CourseHeader course={course}>
        {next && !generating && (
          <Link to={lessonHref(next)} className="btn btn-primary">
            {countCompleted(lessons, completed) > 0 ? 'Continue reading' : 'Start reading'}
          </Link>
        )}
        {canGenerate && (
          <button type="button" onClick={generate} className={`btn ${ready === 0 ? 'btn-primary' : ''}`}>
            {pending === 0 ? 'Retry incomplete lessons' : 'Generate full course'}
          </button>
        )}
        <button type="button" onClick={pdf.exportPdf} disabled={pdf.exporting} className="btn">
          {pdf.exporting ? 'Exporting...' : 'Export PDF'}
        </button>
      </CourseHeader>

      {pdf.error && <p role="alert" className="mt-4 font-semibold text-danger">{pdf.error}</p>}

      {course.outlineStatus === 'degraded' && (
        <Notice tone="border-warning">
          This course outline is fallback content. Generating lessons will not replace it — create a new
          course to try the outline again.
        </Notice>
      )}

      {generating ? (
        <BuildSign
          modules={course.modules}
          receivedModuleIds={generation.receivedModuleIds}
          note="Leaving this page stops the run. Lessons already written are kept."
          onCancel={run.cancel}
        />
      ) : (
        <>
          <RunResult generation={generation} onRetry={generate} />
          <CourseProgress modules={course.modules} completed={completed} />
        </>
      )}

      <CourseMap
        modules={course.modules}
        lessonHref={lessonHref}
        completed={completed}
        writingModuleId={generating ? course.modules[generation.receivedModuleIds.length]?._id : undefined}
        freshModuleIds={generation.receivedModuleIds}
      />
    </AppShell>
  )
}
