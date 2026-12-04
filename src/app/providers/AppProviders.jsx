import ErrorBoundary from '../../shared/components/ErrorBoundary'
import BusyOverlay from '../../shared/components/BusyOverlay'
import QueryProvider from './QueryProvider'
import { useSessionBootstrap } from '../../features/auth/hooks/useAuth'
import { useSessionKeeper } from '../../features/auth/hooks/useSessionKeeper'

function SessionBootstrap() {
  useSessionBootstrap()
  useSessionKeeper()
  return null
}

// Everything the app needs around the router: errors, data cache, session, and the logo loader
export default function AppProviders({ children }) {
  return (
    <ErrorBoundary>
      <QueryProvider>
        <SessionBootstrap />
        {children}
        <BusyOverlay />
      </QueryProvider>
    </ErrorBoundary>
  )
}