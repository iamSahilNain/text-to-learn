// What this browser remembers about the reader: lessons marked complete, quiz
// answers and the last lesson opened. It is a convenience stored on this
// device, not part of any course, and the server never sees it.
import { useSyncExternalStore } from 'react'

const KEY = 'ttl:progress:v1'
const EMPTY = { completed: {}, answers: {}, last: null }

const listeners = new Set()
let cachedRaw
let cached = EMPTY

function readRaw() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

// Stored data is input like any other: an old or hand-edited value must not
// break a page, so anything unexpected is dropped.
function parse(raw) {
  if (!raw) return EMPTY
  try {
    const value = JSON.parse(raw)
    const last = value?.last
    return {
      completed: isObject(value?.completed) ? value.completed : {},
      answers: isObject(value?.answers) ? value.answers : {},
      last: typeof last?.href === 'string' && last.href.startsWith('/') && typeof last.title === 'string' ? last : null,
    }
  } catch {
    return EMPTY
  }
}

// useSyncExternalStore needs the same object back until the data changes.
export function getProgress() {
  const raw = readRaw()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cached = parse(raw)
  }
  return cached
}

function update(change) {
  const next = change(getProgress())
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage full or blocked: keep it in memory for this visit.
  }
  cachedRaw = readRaw()
  cached = next
  listeners.forEach((listener) => listener())
}

export function setCompleted(lessonId, done) {
  update((state) => {
    const completed = { ...state.completed }
    if (done) completed[lessonId] = true
    else delete completed[lessonId]
    return { ...state, completed }
  })
}

// `option` is the chosen index; null clears the answer so it can be retried.
export function saveAnswer(lessonId, quizKey, option) {
  update((state) => {
    const lessonAnswers = { ...state.answers[lessonId] }
    if (option === null) delete lessonAnswers[quizKey]
    else lessonAnswers[quizKey] = option
    return { ...state, answers: { ...state.answers, [lessonId]: lessonAnswers } }
  })
}

export function rememberLesson(entry) {
  const { last } = getProgress()
  const same = last && Object.keys(entry).every((key) => last[key] === entry[key])
  if (!same) update((state) => ({ ...state, last: entry }))
}

function subscribe(listener) {
  listeners.add(listener)
  // Another tab changing the same data.
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function useProgress() {
  return useSyncExternalStore(subscribe, getProgress)
}
