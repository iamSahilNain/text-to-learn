import { Link, NavLink } from 'react-router-dom'
import { isDemoMode } from '../appMode'
import { demoCoursePath } from '../demo/demoData'
import ThemeToggle from './ThemeToggle'

const REPO_URL = 'https://github.com/iamSahilNain/text-to-learn'
const FRAME_WIDTH = 1200

function Mark() {
  return (
    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 32 32" className="flex-none">
      <rect width="32" height="32" rx="5" fill="var(--color-action)" />
      <g stroke="var(--color-on-action)" fill="var(--color-action)">
        <path d="M9 9v6l10 9h5" fill="none" strokeWidth="3.5" />
        <circle cx="9" cy="8.5" r="3.4" strokeWidth="2.6" />
        <circle cx="24" cy="24" r="3.4" strokeWidth="2.6" />
      </g>
    </svg>
  )
}

const navClass = ({ isActive }) =>
  `px-1.5 py-2 text-sm min-[360px]:px-2.5 font-semibold whitespace-nowrap underline-offset-8 decoration-2 hover:underline sm:px-3 ${
    isActive ? 'underline' : ''
  }`

// Every page -- including loading and error states -- renders inside this
// shell, so the background, header and footer are never re-declared per page.
export default function AppShell({ children, width = FRAME_WIDTH }) {
  return (
    <div className="app-shell flex flex-col bg-canvas text-ink">
      <a
        href="#main"
        className="btn btn-primary sr-only z-50 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-20 border-b-2 border-ink bg-canvas">
        <div
          className="mx-auto flex h-(--header-height) items-center justify-between gap-2 px-4 sm:px-8"
          style={{ maxWidth: FRAME_WIDTH }}
        >
          <Link to="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight whitespace-nowrap">
            <Mark />
            <span className="max-[400px]:sr-only">Text to Learn</span>
          </Link>
          <nav aria-label="Main" className="flex items-center">
            <NavLink to={demoCoursePath()} className={navClass}>
              Sample<span className="max-sm:sr-only"> course</span>
            </NavLink>
            {!isDemoMode && (
              <NavLink to="/courses" className={navClass}>
                My courses
              </NavLink>
            )}
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={navClass({})}>
              GitHub
            </a>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full flex-1 px-4 py-8 sm:px-8 sm:py-12"
        style={{ maxWidth: width }}
      >
        {children}
      </main>

      <footer className="border-t border-border">
        <p className="mx-auto px-4 py-6 text-sm text-muted sm:px-8" style={{ maxWidth: FRAME_WIDTH }}>
          Reading progress and quiz answers stay in this browser.
        </p>
      </footer>
    </div>
  )
}
