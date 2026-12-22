import { formatElapsed, useElapsedSeconds } from '../hooks/useElapsedSeconds'
import { quizKey } from '../lib/courseShape'
import { saveAnswer, useProgress } from '../lib/progress'
import InlineText from './InlineText'
import LessonBlock from './LessonBlock'
import McqBlock from './McqBlock'
import { Notice } from './RunResult'

// Shared between the private LessonPage and the read-only demo lesson view.
// readOnly omits every generate/retry control -- the demo never calls
// /api/lessons/:id/generate, so this is enforced here rather than trusted to
// the caller alone.
export default function LessonBody({ lesson, readOnly = false, generating = false, onGenerate }) {
  const status = lesson.generationStatus

  if (status === 'pending') {
    return generating ? <Writing /> : <NotWritten onGenerate={readOnly ? undefined : onGenerate} />
  }

  return (
    <>
      {!readOnly && status === 'degraded' && (
        <div className="mb-10">
          <Notice
            tone="border-warning"
            action={
              <button type="button" onClick={onGenerate} disabled={generating} className="btn">
                {generating ? 'Generating content...' : 'Retry generation'}
              </button>
            }
          >
            <p className="font-semibold">Fallback content — generation could not complete.</p>
          </Notice>
        </div>
      )}

      {lesson.objectives?.length > 0 && (
        <section className="mb-10 border-l-6 border-(color:--line) pl-5">
          <h2 className="text-base tracking-normal">Learning objectives</h2>
          <ul className="mt-2 space-y-1.5">
            {lesson.objectives.map((objective, index) => (
              <li key={index}>
                <InlineText text={objective} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <LessonBlocks lesson={lesson} />

      {lesson.videos?.length > 0 && <Videos videos={lesson.videos} />}
    </>
  )
}

function LessonBlocks({ lesson }) {
  const answers = useProgress().answers[lesson._id] ?? {}

  return (
    <div className="space-y-6">
      {lesson.content.map((block, index) => {
        if (block.type !== 'mcq') return <LessonBlock key={index} block={block} />
        const key = quizKey(block, index)
        return (
          <div key={index} className="py-4">
            <McqBlock
              block={block}
              selected={block.options[answers[key]] === undefined ? null : answers[key]}
              onSelect={(option) => saveAnswer(lesson._id, key, option)}
            />
          </div>
        )
      })}
    </div>
  )
}

function NotWritten({ onGenerate }) {
  return (
    <div className="rounded-sign border-2 border-dashed border-track p-6 sm:p-10">
      <p className="text-2xl font-bold">This lesson has not been written yet.</p>
      <p className="mt-2 max-w-md text-muted">
        Lessons are written one at a time, when you ask for them. This writes this lesson only.
      </p>
      {onGenerate && (
        <button type="button" onClick={onGenerate} className="btn btn-primary mt-6">
          Generate Lesson Content
        </button>
      )}
    </div>
  )
}

function Writing() {
  const seconds = useElapsedSeconds()
  return (
    <div aria-busy="true">
      <div className="sign p-5 sm:p-6">
        <p role="status" className="text-xl font-bold">Writing this lesson</p>
        <p className="mt-1 text-sm text-sign-muted">
          <span className="tabular-nums">{formatElapsed(seconds)}</span> · Leaving this page stops the request.
        </p>
      </div>
      <div aria-hidden="true" className="mt-8 space-y-4">
        <div className="skeleton h-8 w-1/2" />
        <div className="skeleton h-5 w-full" />
        <div className="skeleton h-5 w-11/12" />
        <div className="skeleton h-5 w-4/5" />
        <div className="skeleton h-36 w-full" />
      </div>
    </div>
  )
}

function Videos({ videos }) {
  return (
    <section className="mt-14">
      <h2 className="text-[1.75rem]">Related videos</h2>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        {videos.map((video) => (
          <a
            key={video.videoId}
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group block overflow-hidden rounded-sign bg-zone"
          >
            {video.thumbnail && <img src={video.thumbnail} alt="" loading="lazy" className="aspect-video w-full object-cover" />}
            <span className="block p-4">
              <span className="line-clamp-2 font-semibold group-hover:underline">{video.title}</span>
              <span className="mt-1 block text-sm text-muted">{video.channel}</span>
            </span>
          </a>
        ))}
      </div>
    </section>
  )
}
