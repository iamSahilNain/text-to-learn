import CodeBlock from './CodeBlock'
import InlineText from './InlineText'

// Quiz blocks are rendered by LessonBody, which owns their saved answers.
export default function LessonBlock({ block }) {
  switch (block.type) {
    case 'heading':
      return (
        <h2 className="pt-6 text-[1.75rem] first:pt-0">
          <InlineText text={block.text} />
        </h2>
      )
    case 'paragraph':
      return (
        <p className="prose-lesson">
          <InlineText text={block.text} />
        </p>
      )
    case 'code':
      return <CodeBlock text={block.text} language={block.language} />
    default:
      return null
  }
}
