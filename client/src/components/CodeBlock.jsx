import { useEffect, useState } from 'react'
import { highlight } from '../lib/highlight'

const TOKEN_CLASS = {
  comment: 'text-sign-muted italic',
  string: 'text-code-string',
  number: 'text-code-number',
  keyword: 'text-code-keyword',
}

// Code is never passed through InlineText: highlight() only labels slices, so
// what is shown and what is copied is exactly the text that was stored.
export default function CodeBlock({ text, language }) {
  const [copyLabel, setCopyLabel] = useState('Copy')

  useEffect(() => {
    if (copyLabel === 'Copy') return undefined
    const timer = setTimeout(() => setCopyLabel('Copy'), 2000)
    return () => clearTimeout(timer)
  }, [copyLabel])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopyLabel('Copied')
    } catch {
      setCopyLabel('Copy failed')
    }
  }

  return (
    <div className="sign overflow-hidden font-mono text-[0.84375rem]">
      <div className="flex items-center justify-between pt-2 pr-2 pl-4 text-sign-muted sm:pl-5">
        <span>{language}</span>
        <button
          type="button"
          onClick={copy}
          className="cursor-pointer rounded-sm px-2 py-1 font-sans text-sm font-semibold -outline-offset-2 hover:text-on-sign"
        >
          <span aria-live="polite">{copyLabel}</span>
        </button>
      </div>
      {/* Focusable, so a long line can be scrolled from the keyboard. */}
      <pre tabIndex={0} className="overflow-x-auto px-4 pt-1 pb-4 leading-relaxed -outline-offset-4 sm:px-5 sm:pb-5">
        <code>
          {highlight(text, language).map((token, index) => (
            <span key={index} className={TOKEN_CLASS[token.type]}>
              {token.text}
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}
