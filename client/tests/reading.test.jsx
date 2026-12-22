import { describe, expect, test, vi } from 'vitest'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import ThemeToggle from '../src/components/ThemeToggle'
import CodeBlock from '../src/components/CodeBlock'
import { highlight } from '../src/lib/highlight'
import { getProgress, rememberLesson, setCompleted } from '../src/lib/progress'
import { course, courseModule, jsonResponse, lesson, mockFetch, renderCourseRoute, renderLessonRoute } from './helpers.jsx'

const QUIZ = { type: 'mcq', question: 'Who owns it?', options: ['s', 'nobody'], answer: 0, explanation: 'It moves.' }

// Course ids are unique per test: the outline hook keeps the last one it saw.
function lessonRoutes(courseId, { outline = 'ok' } = {}) {
  const written = (id, title) => lesson(id, {
    title,
    generationStatus: 'ready',
    content: [{ type: 'paragraph', text: `About ${title}.` }, QUIZ],
    courseId,
  })
  const lessons = [written('l1', 'Ownership'), written('l2', 'Borrowing')]
  return [
    [/^\/api\/lessons\/(l1|l2)$/, async ({ path }) => jsonResponse(lessons.find((entry) => path.endsWith(entry._id)))],
    [`/api/courses/${courseId}`, async () => (outline === 'ok'
      ? jsonResponse(course(courseId, [courseModule('m1', lessons, { title: 'Basics' })], { title: 'Rust' }))
      : jsonResponse({ error: { code: 'internal_error', message: 'Something went wrong' } }, { status: 500 }))],
  ]
}

describe('moving through a course', () => {
  test('a lesson shows its place in the course and links to the next one', async () => {
    mockFetch(lessonRoutes('outline-ok'))
    render(renderLessonRoute('l1'))

    expect(await screen.findByText(/Lesson 1 of 2 · /)).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Lesson navigation' })
    expect(within(nav).queryByRole('link', { name: /Previous/ })).not.toBeInTheDocument()
    await userEvent.click(within(nav).getByRole('link', { name: /Borrowing/ }))

    expect(await screen.findByRole('heading', { name: 'Borrowing', level: 1 })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: /End of the line/ })).toHaveAttribute('href', '/course/outline-ok')
  })

  test('a course that fails to load leaves the lesson readable with a way back', async () => {
    mockFetch(lessonRoutes('outline-down', { outline: 'fail' }))
    render(renderLessonRoute('l1'))

    expect(await screen.findByText('About Ownership.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to course' })).toHaveAttribute('href', '/course/outline-down')
    expect(screen.queryByRole('navigation', { name: 'Lesson navigation' })).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('what the browser remembers', () => {
  test('a completed lesson is marked on the course page and can be undone', async () => {
    mockFetch(lessonRoutes('done-course'))
    const reading = render(renderLessonRoute('l1'))
    await userEvent.click(await screen.findByRole('button', { name: 'Mark as completed' }))
    expect(screen.getByRole('button', { name: 'Completed', pressed: true })).toBeInTheDocument()
    reading.unmount()

    render(renderCourseRoute('done-course'))
    expect(within(await screen.findByRole('link', { name: /^Ownership/ })).getByText('Completed')).toBeInTheDocument()
    expect(within(screen.getByRole('link', { name: /^Borrowing/ })).getByText('Ready')).toBeInTheDocument()

    act(() => setCompleted('l1', false))
    expect(within(screen.getByRole('link', { name: /^Ownership/ })).getByText('Ready')).toBeInTheDocument()
  })

  test('a quiz answer survives leaving the lesson, and a wrong one can be tried again', async () => {
    mockFetch(lessonRoutes('quiz-course'))
    const first = render(renderLessonRoute('l1'))
    await userEvent.click(await screen.findByRole('button', { name: '2. nobody' }))
    expect(screen.getByText('Not quite.')).toBeInTheDocument()
    first.unmount()

    render(renderLessonRoute('l1'))
    expect(await screen.findByText('Not quite.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.queryByText('Not quite.')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '1. s' }))
    expect(screen.getByText('Correct!')).toBeInTheDocument()
  })

  test('damaged or unexpected stored data is ignored', () => {
    localStorage.setItem('ttl:progress:v1', '{not json')
    expect(getProgress()).toEqual({ completed: {}, answers: {}, last: null })

    localStorage.setItem('ttl:progress:v1', JSON.stringify({ completed: [], answers: 3, last: { href: 'https://elsewhere.example', title: 'x' } }))
    expect(getProgress()).toEqual({ completed: {}, answers: {}, last: null })
  })

  test('blocked storage still tracks progress for the visit', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    rememberLesson({ href: '/lesson/l1', title: 'Ownership' })
    setCompleted('l1', true)
    expect(getProgress()).toMatchObject({ completed: { l1: true }, last: { title: 'Ownership' } })
  })
})

describe('code blocks', () => {
  test.each([
    ['rust', "fn first<'a>(s: &'a str) -> char { 'x' } // lifetime"],
    ['jsx', "const a = `n: ${1.5}` /* note */\nreturn <h1 title='it\\'s'>{a}</h1>"],
    ['python', 'def f(x):  # comment "quoted"\n    return "a # b"'],
    ['sql', "SELECT * FROM t WHERE name = 'x' -- done"],
    ['brainfuck', '+[-->-[>>+>'],
  ])('highlighting %s never changes the code', (language, code) => {
    expect(highlight(code, language).map((token) => token.text).join('')).toBe(code)
  })

  test('a hash inside a string is not a comment, and a lifetime is not a string', () => {
    expect(highlight('x = "a # b"', 'python').some((token) => token.type === 'comment')).toBe(false)
    expect(highlight("fn f<'a>(s: &'a str) {}", 'rust').some((token) => token.type === 'string')).toBe(false)
  })

  test('Copy puts the exact source on the clipboard and says when it could not', async () => {
    const user = userEvent.setup()
    const code = 'let a = 1; // `kept`\n'
    render(<CodeBlock text={code} language="js" />)
    await user.click(screen.getByRole('button', { name: 'Copy' }))
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument()
    expect(await navigator.clipboard.readText()).toBe(code)

    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'))
    await user.click(screen.getByRole('button', { name: 'Copied' }))
    expect(await screen.findByRole('button', { name: 'Copy failed' })).toBeInTheDocument()
  })
})

test('the theme button switches the page and the choice is kept', async () => {
  const first = render(<ThemeToggle />)
  await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'))
  await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
  expect(document.documentElement.dataset.theme).toBe('dark')
  first.unmount()

  render(<ThemeToggle />)
  expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument()
})
