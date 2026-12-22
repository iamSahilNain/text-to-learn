import { Link } from 'react-router-dom'
import AppShell from './AppShell'
import { StatePanel } from './StatePanel'

// Shared by an unresolved demo slug, a private route requested from a demo
// build, and the general catch-all route. Never silently queries a private
// record or pretends an arbitrary id exists.
export default function DemoNotFound({
  message = "That page doesn't exist in this sample.",
  linkTo = '/',
  linkLabel = 'Back home',
}) {
  return (
    <AppShell>
      <StatePanel title={message}>
        <Link to={linkTo} className="btn btn-primary">
          {linkLabel}
        </Link>
      </StatePanel>
    </AppShell>
  )
}
