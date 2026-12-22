import { CheckIcon, CrossIcon } from './Icons'
import InlineText from './InlineText'

// One question. The answer lives with the caller: a lesson saves it, the home
// page only holds it for the visit. `selected` is null until it is answered.
export default function McqBlock({ block, selected, onSelect }) {
  const answered = selected !== null
  const correct = selected === block.answer

  return (
    <section aria-label="Quiz question" className="rounded-sign border-2 border-ink p-5 sm:p-7">
      <p className="text-sm font-semibold text-muted">Check your understanding</p>
      <p className="mt-2 text-xl leading-snug font-bold">
        <InlineText text={block.question} />
      </p>
      <div className="mt-5 grid gap-2.5">
        {block.options.map((option, index) => {
          const mark = answered && (index === block.answer ? 'right' : index === selected ? 'wrong' : null)
          return (
            <button
              key={index}
              type="button"
              // aria-disabled keeps keyboard focus here once it is answered.
              aria-disabled={answered}
              onClick={() => !answered && onSelect(index)}
              className={`flex w-full items-start gap-3 rounded-sign border-2 px-4 py-3 text-left ${
                mark === 'right'
                  ? 'border-success'
                  : mark === 'wrong'
                    ? 'border-danger'
                    : answered
                      ? 'border-transparent bg-zone text-muted'
                      : 'cursor-pointer border-transparent bg-zone hover:border-ink'
              }`}
            >
              <span className="font-bold tabular-nums">{index + 1}.</span>{' '}
              <span className="min-w-0 flex-1">
                <InlineText text={option} />
              </span>
              {mark === 'right' && (
                <span className="text-success">
                  <CheckIcon size={24} strokeWidth={3} />
                  <span className="sr-only">Correct answer</span>
                </span>
              )}
              {mark === 'wrong' && (
                <span className="text-danger">
                  <CrossIcon size={24} strokeWidth={3} />
                  <span className="sr-only">Your answer</span>
                </span>
              )}
            </button>
          )
        })}
      </div>
      {/* Always present, so the result is announced when it appears. */}
      <div role="status">
        {answered && (
          <div className="mt-5">
            <p className={`text-lg font-bold ${correct ? 'text-success' : 'text-danger'}`}>
              {correct ? 'Correct!' : 'Not quite.'}
            </p>
            {block.explanation && (
              <p className="mt-1">
                <InlineText text={block.explanation} />
              </p>
            )}
          </div>
        )}
      </div>
      {answered && !correct && (
        <button type="button" onClick={() => onSelect(null)} className="btn mt-5">
          Try again
        </button>
      )}
    </section>
  )
}
