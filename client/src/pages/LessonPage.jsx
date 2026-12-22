import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { fetchJson, invalidResponse, isValidLesson } from '../api'
import { useCourseOutline } from '../hooks/useCourseOutline'
import AppShell from '../components/AppShell'
import LessonBody from '../components/LessonBody'
import LessonView from '../components/LessonView'
import { Loading, StatePanel } from '../components/StatePanel'
import { useDocumentTitle } from '../useDocumentTitle'

export default function LessonPage() {
  const { lessonId } = useParams()
  const [lesson, setLesson] = useState(null)
  const [loadStatus, setLoadStatus] = useState('loading') // loading | ready | not-found | error
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [generating, setGenerating] = useState(false)
  const [generationError, setGenerationError] = useState('')

  // The generate request has its own lifecycle: the loaded lesson must
  // survive a failed regeneration untouched.
  const requestTokenRef = useRef(0)
  const requestControllerRef = useRef(null)
  const busyRef = useRef(false)

  const course = useCourseOutline(lesson?.courseId)

  useDocumentTitle(lesson ? `${lesson.title} | Text to Learn` : 'Text to Learn')

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    fetchJson(`/api/lessons/${lessonId}`, { signal: controller.signal })
      .then((data) => {
        if (!active) return
        if (!isValidLesson(data)) throw invalidResponse('lesson')
        setLesson(data)
        setLoadStatus('ready')
      })
      .catch((err) => {
        if (!active || err?.name === 'AbortError') return
        setLoadStatus(err?.status === 404 ? 'not-found' : 'error')
        setLoadError(err?.message || 'Failed to load lesson.')
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [lessonId, loadAttempt])

  useEffect(() => () => {
    requestTokenRef.current += 1
    requestControllerRef.current?.abort()
  }, [])

  function retryLoad() {
    setLoadStatus('loading')
    setLoadError('')
    setLoadAttempt((attempt) => attempt + 1)
  }

  async function handleGenerate() {
    if (busyRef.current) return
    busyRef.current = true

    requestTokenRef.current += 1
    const token = requestTokenRef.current
    const controller = new AbortController()
    requestControllerRef.current = controller

    setGenerating(true)
    setGenerationError('')

    try {
      const data = await fetchJson(`/api/lessons/${lessonId}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force: false }),
        signal: controller.signal,
      })
      if (requestTokenRef.current !== token || controller.signal.aborted) return
      if (!isValidLesson(data) || data._id !== lessonId) throw invalidResponse('lesson')
      // Only a complete, valid lesson replaces what is on screen.
      setLesson(data)
    } catch (err) {
      if (err?.name === 'AbortError' || requestTokenRef.current !== token) return
      setGenerationError(err?.message || 'Generation failed.')
    } finally {
      if (requestControllerRef.current === controller) {
        requestControllerRef.current = null
        busyRef.current = false
        setGenerating(false)
      }
    }
  }

  if (loadStatus === 'loading') return <AppShell><Loading label="Loading lesson..." /></AppShell>

  if (loadStatus === 'not-found') return (
    <AppShell>
      <StatePanel title="Lesson not found" detail="It may have been removed, or the link may be incomplete.">
        <Link to="/courses" className="btn btn-primary">See my courses</Link>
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

  return (
    <AppShell>
      <LessonView
        lesson={lesson}
        course={course && withLesson(course, lesson)}
        // The server derives courseId from the lesson's module. Without it, a
        // direct lesson link still has somewhere to go back to.
        courseHref={lesson.courseId ? `/course/${lesson.courseId}` : '/courses'}
        lessonHref={(entry) => `/lesson/${entry._id}`}
      >
        {generationError && <p role="alert" className="mb-6 font-semibold text-danger">{generationError}</p>}
        <LessonBody lesson={lesson} generating={generating} onGenerate={handleGenerate} />
      </LessonView>
    </AppShell>
  )
}

// The outline was read once; the lesson on screen may have been written since.
function withLesson(course, lesson) {
  return {
    ...course,
    modules: course.modules.map((courseModule) => ({
      ...courseModule,
      lessons: courseModule.lessons.map((entry) => (entry._id === lesson._id ? lesson : entry)),
    })),
  }
}
