import { Link } from 'react-router-dom'
import { isDemoMode } from '../appMode'
import { useProgress } from '../lib/progress'
import { ArrowRightIcon } from './Icons'

// The last lesson opened in this browser. A demo build cannot open private
// lessons, so it only offers one from the sample.
export default function ContinueCard() {
  const { last } = useProgress()
  if (!last || (isDemoMode && !last.href.startsWith('/demo/'))) return null

  return (
    <Link to={last.href} className="sign group mb-10 flex items-center justify-between gap-4 p-4 sm:mb-14 sm:px-6">
      <span className="min-w-0">
        <span className="block text-sm text-sign-muted">Pick up where you left off</span>
        <span className="block text-lg leading-snug font-bold group-hover:underline">
          {last.title}
          {last.courseTitle && <span className="font-medium text-sign-muted"> · {last.courseTitle}</span>}
        </span>
      </span>
      <ArrowRightIcon size={24} strokeWidth={3} className="flex-none transition-transform group-hover:translate-x-1" />
    </Link>
  )
}
