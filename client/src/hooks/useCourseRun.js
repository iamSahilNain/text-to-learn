import { useCallback, useEffect, useRef } from 'react'
import { ApiError } from '../api'
import { consumeCourseEvents } from '../sse'

/**
 * Runs one generation stream at a time against generationReducer. CoursePage
 * opens the stream with fetch and the demo replays a recorded one, so the
 * token, cancel and cleanup rules are written once and behave the same.
 *
 * `openStream(signal)` resolves to the streaming Response.
 */
export function useCourseRun({ courseId, course, dispatch }) {
  // The single allocator for generation tokens. Every dispatch from inside an
  // async run carries the token it was started with.
  const tokenRef = useRef(0)
  const controllerRef = useRef(null)
  const busyRef = useRef(false)

  // Invalidate before aborting: no queued event can then reach the reducer.
  useEffect(
    () => () => {
      tokenRef.current += 1
      controllerRef.current?.abort()
      controllerRef.current = null
      busyRef.current = false
    },
    [],
  )

  const start = useCallback(
    async (openStream) => {
      // Synchronous guard: a second click lands before React has re-rendered
      // the disabled button.
      if (busyRef.current) return
      busyRef.current = true

      tokenRef.current += 1
      const token = tokenRef.current
      const controller = new AbortController()
      controllerRef.current = controller

      const isCurrent = () => tokenRef.current === token && !controller.signal.aborted

      dispatch({ type: 'START', token })

      try {
        const response = await openStream(controller.signal)

        await consumeCourseEvents(response, {
          isCurrent,
          onModule: (courseModule) => dispatch({ type: 'MODULE_RECEIVED', token, module: courseModule }),
          onDone: (summary) => {
            const problem = summaryProblem(summary, courseId, course)
            if (problem) {
              dispatch({ type: 'ERROR', token, error: { code: 'invalid_response', message: problem, retriable: true } })
              return
            }
            dispatch({ type: 'DONE', token, summary })
          },
          onError: (payload) => dispatch({ type: 'ERROR', token, error: payload }),
        })
      } catch (err) {
        if (err?.name !== 'AbortError' && isCurrent()) {
          dispatch({
            type: 'ERROR',
            token,
            error: {
              code: err?.code || 'request_failed',
              message: err?.message || 'Generation failed.',
              retriable: err instanceof ApiError ? err.retriable : true,
            },
          })
        }
      } finally {
        // An older run's cleanup must never clear a newer run's controller.
        if (controllerRef.current === controller) {
          controllerRef.current = null
          busyRef.current = false
        }
      }
    },
    [courseId, course, dispatch],
  )

  const cancel = useCallback(() => {
    tokenRef.current += 1
    dispatch({ type: 'CANCEL', token: tokenRef.current })
    const controller = controllerRef.current
    controllerRef.current = null
    busyRef.current = false
    controller?.abort()
  }, [dispatch])

  return { start, cancel }
}

// A completion record has to describe the course actually on screen.
function summaryProblem(summary, courseId, course) {
  if (summary.courseId !== courseId) return 'The server reported a different course.'
  const { readyLessons, degradedLessons, totalLessons } = summary
  if (readyLessons < 0 || degradedLessons < 0 || totalLessons < 0) return 'The server reported impossible counts.'
  if (readyLessons + degradedLessons !== totalLessons) return 'The server reported inconsistent counts.'
  if (summary.status === 'complete' && degradedLessons !== 0) return 'The server reported inconsistent counts.'
  if (summary.status === 'degraded' && degradedLessons === 0) return 'The server reported inconsistent counts.'
  const expected = course ? course.modules.reduce((total, entry) => total + entry.lessons.length, 0) : totalLessons
  if (totalLessons !== expected) return 'The server reported a different lesson count.'
  return null
}
