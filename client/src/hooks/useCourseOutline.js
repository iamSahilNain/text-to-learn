import { useEffect, useState } from 'react'
import { fetchJson, isValidCourse } from '../api'

// The last outline loaded, so moving to the next lesson of the same course
// does not blank the outline while it is read again.
let recent = null

// The course around a lesson, for the outline and next/previous links. It is
// an extra: until it arrives, or if it never does, the result is null and the
// lesson page carries on without it.
export function useCourseOutline(courseId) {
  const [course, setCourse] = useState(null)

  useEffect(() => {
    if (!courseId) return undefined
    const controller = new AbortController()
    fetchJson(`/api/courses/${courseId}`, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted || !isValidCourse(data)) return
        recent = data
        setCourse(data)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [courseId])

  // Moving to a lesson of another course must not show this one's outline.
  return [course, recent].find((entry) => entry && entry._id === courseId) ?? null
}
