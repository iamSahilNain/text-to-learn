import { useCallback, useReducer } from 'react'
import { outlineOf, replayResponse } from '../demo/replayStream'
import { generationReducer, initialGenerationState } from '../generationReducer'
import { useCourseRun } from './useCourseRun'

// Plays the prepared sample back as a build. The course is emptied to its
// outline and streamed in again through the same run hook, stream reader and
// reducer that CoursePage uses. `startEmpty` is for a caller that is about to
// play it straight away.
export function useSampleReplay(course, { startEmpty = false } = {}) {
  const [{ course: shown, generation }, dispatch] = useReducer(generationReducer, null, () =>
    generationReducer(initialGenerationState, {
      type: 'LOAD_SUCCESS',
      course: startEmpty ? outlineOf(course) : course,
    }),
  )
  const { start, cancel } = useCourseRun({ courseId: course._id, course, dispatch })

  const replay = useCallback(() => {
    dispatch({ type: 'LOAD_SUCCESS', course: outlineOf(course) })
    start((signal) => Promise.resolve(replayResponse(course, { signal })))
  }, [course, start])

  const stop = useCallback(() => {
    cancel()
    dispatch({ type: 'LOAD_SUCCESS', course })
  }, [course, cancel])

  const generating = generation.status === 'generating'
  const writing = generating ? shown.modules[generation.receivedModuleIds.length] : undefined
  return { shown, generation, generating, writingModuleId: writing?._id, replay, stop }
}
