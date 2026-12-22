// Pure questions about a course or lesson object, shared by several views.

const LINE_COUNT = 6

// Everything inside an element with this style draws in the module's colour.
export function lineStyle(moduleIndex) {
  return { '--line': `var(--color-line-${(moduleIndex % LINE_COUNT) + 1})` }
}

export function allLessons(modules) {
  return modules.flatMap((courseModule) => courseModule.lessons)
}

export function countByStatus(lessons) {
  const counts = { ready: 0, degraded: 0, pending: 0 }
  for (const lesson of lessons) counts[lesson.generationStatus] += 1
  return { ...counts, total: lessons.length }
}

export function countCompleted(lessons, completed) {
  return lessons.filter((lesson) => completed[lesson._id]).length
}

// The first written lesson the reader has not marked complete.
export function nextUnread(modules, completed) {
  return (
    allLessons(modules).find((lesson) => lesson.generationStatus === 'ready' && !completed[lesson._id]) ?? null
  )
}

// How a lesson is drawn on a map. What the server says about the content wins
// over what the reader did: fallback text is never shown as finished.
export function lessonState(lesson, { completed = {}, writing = false } = {}) {
  if (lesson.generationStatus === 'degraded') return 'degraded'
  if (lesson.generationStatus === 'pending') return writing ? 'writing' : 'pending'
  return completed[lesson._id] ? 'done' : 'ready'
}

// A module has no stored status. It is whatever its lessons say it is, and
// an empty module is not a finished one.
export function moduleBadge(courseModule) {
  const { total, ready, pending, degraded } = countByStatus(courseModule.lessons)
  if (total === 0) return null
  if (pending > 0) return { text: `${ready} of ${total} lessons ready`, tone: 'text-muted' }
  if (degraded > 0) return { text: 'Fallback', tone: 'text-warning' }
  return { text: 'Ready', tone: 'text-success' }
}

// Where a lesson sits in its course, and what is on either side of it.
export function locateLesson(modules, lessonId) {
  const lessons = allLessons(modules)
  const index = lessons.findIndex((lesson) => lesson._id === lessonId)
  if (index === -1) return null
  const moduleIndex = modules.findIndex((courseModule) => courseModule.lessons.includes(lessons[index]))
  return {
    moduleIndex,
    moduleTitle: modules[moduleIndex].title,
    position: index + 1,
    total: lessons.length,
    previous: lessons[index - 1] ?? null,
    next: lessons[index + 1] ?? null,
  }
}

// An estimate from the word count, at an unhurried 200 words a minute.
export function readingMinutes(lesson) {
  const text = lesson.content
    .flatMap((block) => [block.text, block.question, block.explanation, ...(block.options ?? [])])
    .filter(Boolean)
    .join(' ')
  return Math.max(1, Math.round(text.split(/\s+/).length / 200))
}

// The question text is part of the key, so a lesson that is written again does
// not inherit an answer to a different question.
export function quizKey(block, index) {
  return `${index}:${block.question}`
}
