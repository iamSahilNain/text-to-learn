// The public demo cannot call a model. To show a course being written, it
// replays the prepared sample as the same server-sent events the API emits, so
// the real stream reader and reducer do the work. Nothing is generated.

// The sample as it looks straight after the outline step: titles, no lessons.
export function outlineOf(course) {
  return {
    ...course,
    modules: course.modules.map((courseModule) => ({
      ...courseModule,
      lessons: courseModule.lessons.map((lesson) => ({
        ...lesson,
        objectives: [],
        content: [],
        generationStatus: 'pending',
      })),
    })),
  }
}

const record = (event, data) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`

function pause(ms, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer)
      reject(new DOMException('Replay cancelled', 'AbortError'))
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort)
      resolve()
    }, ms)
    if (signal?.aborted) abort()
    else signal?.addEventListener('abort', abort, { once: true })
  })
}

export function replayResponse(course, { signal, moduleMs = 2400 } = {}) {
  const lessons = course.modules.flatMap((courseModule) => courseModule.lessons)
  const encoder = new TextEncoder()

  const body = new ReadableStream({
    async start(controller) {
      try {
        for (const courseModule of course.modules) {
          await pause(moduleMs, signal)
          controller.enqueue(encoder.encode(record('module', courseModule)))
        }
        controller.enqueue(
          encoder.encode(
            record('done', {
              courseId: course._id,
              status: 'complete',
              readyLessons: lessons.length,
              degradedLessons: 0,
              totalLessons: lessons.length,
            }),
          ),
        )
        controller.close()
      } catch (error) {
        controller.error(error)
      }
    },
  })

  return new Response(body, { headers: { 'content-type': 'text/event-stream' } })
}
