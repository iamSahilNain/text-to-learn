import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchJson, invalidResponse, isValidCourseList } from '../api'
import AppShell from '../components/AppShell'
import { Notice } from '../components/RunResult'
import { lineStyle } from '../lib/courseShape'
import { useDocumentTitle } from '../useDocumentTitle'

const PAGE_SIZE = 20

export default function CoursesList() {
  useDocumentTitle('Courses | Text to Learn')
  const [state, setState] = useState({
    courses: [],
    page: 1,
    hasMore: false,
    loadStatus: 'loading', // loading | ready | error
    error: null,
  })
  const [requestedPage, setRequestedPage] = useState(1)

  // A monotonic id per request, plus a synchronous guard: rapid Next clicks
  // must not queue several fetches before the first render lands.
  const requestIdRef = useRef(0)
  const busyRef = useRef(false)
  const controllerRef = useRef(null)

  const load = useCallback(async (page) => {
    if (busyRef.current) return
    busyRef.current = true

    requestIdRef.current += 1
    const requestId = requestIdRef.current
    const controller = new AbortController()
    controllerRef.current = controller

    // Existing cards and the last successful page stay put while the next
    // page is in flight.
    setState((previous) => ({ ...previous, loadStatus: 'loading', error: null }))
    setRequestedPage(page)

    try {
      const payload = await fetchJson(`/api/courses?page=${page}&limit=${PAGE_SIZE}`, {
        signal: controller.signal,
      })
      if (requestIdRef.current !== requestId) return
      if (!isValidCourseList(payload, { page, pageSize: PAGE_SIZE })) throw invalidResponse('course list')

      setState({
        courses: payload.courses,
        page: payload.page,
        hasMore: payload.hasMore,
        loadStatus: 'ready',
        error: null,
      })
    } catch (err) {
      if (err?.name === 'AbortError' || requestIdRef.current !== requestId) return
      // The previously loaded page is kept: a failure loses nothing.
      setState((previous) => ({
        ...previous,
        loadStatus: 'error',
        error: err?.message || 'Failed to load courses.',
      }))
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null
        busyRef.current = false
      }
    }
  }, [])

  useEffect(() => {
    load(1)
    return () => {
      requestIdRef.current += 1
      controllerRef.current?.abort()
      controllerRef.current = null
      busyRef.current = false
    }
  }, [load])

  const { courses, page, hasMore, loadStatus, error } = state
  const loading = loadStatus === 'loading'
  const showEmptyState = loadStatus === 'ready' && courses.length === 0

  return (
    <AppShell>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
        <h1 className="text-5xl leading-none sm:text-7xl">My courses</h1>
        <Link to="/" className="btn btn-primary">
          Create a course
        </Link>
      </div>

      {/* Reserved height: the list does not jump when a page turns. */}
      <p role="status" className="mt-6 h-6 font-semibold text-muted">
        {loading && 'Loading courses...'}
      </p>

      {loadStatus === 'error' && (
        <Notice
          tone="border-danger"
          action={<button type="button" onClick={() => load(requestedPage)} className="btn">Retry</button>}
        >
          <p role="alert" className="font-semibold">{error}</p>
        </Notice>
      )}

      {showEmptyState && (
        <p className="mt-4 text-2xl font-bold">
          {page === 1
            ? 'No courses yet — generate one from the home page.'
            : 'No courses on this page.'}
        </p>
      )}

      {loading && courses.length === 0 && (
        <div aria-hidden="true" className="mt-4 space-y-4">
          {[0, 1, 2].map((row) => <div key={row} className="skeleton h-32" />)}
        </div>
      )}

      {courses.length > 0 && (
        <ul className="mt-4 border-t-2 border-ink">
          {courses.map((course) => <CourseRow key={course._id} course={course} />)}
        </ul>
      )}

      {(page > 1 || hasMore || courses.length > 0 || showEmptyState) && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-between gap-4">
          <button type="button" onClick={() => load(page - 1)} disabled={loading || page <= 1} className="btn">
            Previous
          </button>
          <p className="font-semibold tabular-nums">Page {page}</p>
          <button type="button" onClick={() => load(page + 1)} disabled={loading || !hasMore} className="btn">
            Next
          </button>
        </nav>
      )}
    </AppShell>
  )
}

// The list endpoint sends module ids and nothing about lessons, so a row can
// show how many lines a course has, but not which lessons have been written.
function CourseRow({ course }) {
  const moduleCount = course.modules?.length ?? 0

  return (
    <li className="border-b border-border">
      <Link to={`/course/${course._id}`} className="group grid gap-x-12 gap-y-4 py-6 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0">
          <h2 className="text-2xl underline-offset-4 group-hover:underline">{course.title}</h2>
          {course.description && <p className="mt-1.5 line-clamp-2 max-w-2xl text-muted">{course.description}</p>}
          {course.outlineStatus === 'degraded' && <p className="mt-1.5 text-sm text-warning">Fallback outline</p>}
        </div>
        <div className="self-center">
          <div aria-hidden="true" className="flex gap-1.5">
            {Array.from({ length: moduleCount }, (_, index) => (
              <span key={index} className="h-2 flex-1 bg-(--line)" style={lineStyle(index)} />
            ))}
          </div>
          <p className="mt-2.5 flex justify-between gap-4 text-sm text-muted">
            <span>{moduleCount > 0 && `${moduleCount} ${moduleCount === 1 ? 'module' : 'modules'}`}</span>
            {course.createdAt && <span>{new Date(course.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>}
          </p>
        </div>
      </Link>
    </li>
  )
}
