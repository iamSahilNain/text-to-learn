import { describe, expect, test } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import { DemoCourseRoute } from '../src/App'
import SampleBuild from '../src/components/SampleBuild'
import { DEMO_COURSE } from '../src/demo/demoData'
import { outlineOf, replayResponse } from '../src/demo/replayStream'
import { consumeCourseEvents } from '../src/sse'
import { mockFetch } from './helpers.jsx'

const [FIRST, SECOND] = DEMO_COURSE.modules
const TOTAL = DEMO_COURSE.modules.flatMap((entry) => entry.lessons).length
const SLOW = { timeout: 8000 }

function renderSample() {
  return render(
    <MemoryRouter initialEntries={['/demo/react-fundamentals']}>
      <Routes>
        <Route path="/demo/:courseSlug" element={<DemoCourseRoute />} />
      </Routes>
    </MemoryRouter>,
  )
}

const lessonRow = (lesson) => screen.getByRole('link', { name: new RegExp(lesson.title) })

describe('replayStream', () => {
  test('the real stream reader accepts every record, in module order', async () => {
    const received = []
    let summary
    await consumeCourseEvents(replayResponse(DEMO_COURSE, { moduleMs: 0 }), {
      isCurrent: () => true,
      onModule: (entry) => received.push(entry),
      onDone: (value) => { summary = value },
      onError: () => { throw new Error('unexpected error record') },
    })
    expect(received).toEqual(DEMO_COURSE.modules)
    expect(summary).toMatchObject({ courseId: DEMO_COURSE._id, status: 'complete', readyLessons: TOTAL })
  })

  test('the outline keeps titles and drops everything that has not been written', () => {
    const lessons = outlineOf(DEMO_COURSE).modules.flatMap((entry) => entry.lessons)
    expect(lessons.map((lesson) => lesson.title)).toEqual(
      DEMO_COURSE.modules.flatMap((entry) => entry.lessons.map((lesson) => lesson.title)),
    )
    expect(lessons.every((lesson) => lesson.generationStatus === 'pending' && lesson.content.length === 0)).toBe(true)
    // The sample itself is shared by every demo page and must stay complete.
    expect(FIRST.lessons[0].generationStatus).toBe('ready')
  })
})

describe('replaying the sample course', () => {
  test('modules go from not generated to ready one at a time, without a request', async () => {
    const fetchMock = mockFetch([])
    renderSample()
    await userEvent.click(await screen.findByRole('button', { name: 'Replay the build' }))

    expect(screen.getByText('Processed 0 of 2 modules…')).toBeInTheDocument()
    expect(within(lessonRow(FIRST.lessons[0])).getByText('Not generated')).toBeInTheDocument()

    expect(await screen.findByText('Processed 1 of 2 modules…', {}, SLOW)).toBeInTheDocument()
    expect(within(lessonRow(FIRST.lessons[0])).getByText('Ready')).toBeInTheDocument()
    expect(within(lessonRow(SECOND.lessons[0])).getByText('Not generated')).toBeInTheDocument()

    expect(await screen.findByText(`All ${TOTAL} lessons are ready.`, {}, SLOW)).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  }, 12000)

  test('cancelling puts the complete sample back', async () => {
    mockFetch([])
    renderSample()
    await userEvent.click(await screen.findByRole('button', { name: 'Replay the build' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel generation' }))

    expect(screen.getByText(`${TOTAL} of ${TOTAL} lessons ready`)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Replay the build' })).toBeInTheDocument()
  })
})

describe('the build on the home page', () => {
  const renderBuild = () => render(<MemoryRouter><SampleBuild /></MemoryRouter>)

  test('does not start by itself when it cannot tell that it is on screen', () => {
    renderBuild()
    expect(screen.getByRole('button', { name: 'Replay the build' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: FIRST.lessons[0].title })).toBeInTheDocument()
  })

  test('logs each event and shows the first lesson of the module that just arrived', async () => {
    const { container } = renderBuild()
    const eventNames = () => [...container.querySelectorAll('ol li')].map((item) => item.textContent.match(/^event: (module|done)/)?.[1]).filter(Boolean)

    await userEvent.click(screen.getByRole('button', { name: 'Replay the build' }))
    expect(eventNames()).toEqual([])
    expect(screen.queryByRole('heading', { name: FIRST.lessons[0].title })).not.toBeInTheDocument()

    expect(await screen.findByRole('heading', { name: FIRST.lessons[0].title }, SLOW)).toBeInTheDocument()
    expect(eventNames()).toEqual(['module'])

    expect(await screen.findByRole('heading', { name: SECOND.lessons[0].title }, SLOW)).toBeInTheDocument()
    await waitFor(() => expect(eventNames()).toEqual(['module', 'module', 'done']))
  }, 12000)

  test('skipping to the end shows the finished course and stops the stream', async () => {
    renderBuild()
    await userEvent.click(screen.getByRole('button', { name: 'Replay the build' }))
    await userEvent.click(screen.getByRole('button', { name: 'Skip to the end' }))

    expect(screen.getByRole('heading', { name: FIRST.lessons[0].title })).toBeInTheDocument()
    await new Promise((resolve) => setTimeout(resolve, 2600))
    expect(screen.queryByText('event:')).not.toBeInTheDocument()
  }, 8000)
})
