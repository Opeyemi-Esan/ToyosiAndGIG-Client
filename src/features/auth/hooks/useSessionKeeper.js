import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '../store/authStore'
import * as authApi from '../api/authApi'
import { refreshSession } from '../../../services/apiClient'

// No activity for this long = signed out. The backend's token and refresh cookie live the same 5 minutes.
export const IDLE_LIMIT_MS = 5 * 60_000

// While someone is active, the session is renewed at most this often. Because every renewal gives a fresh
// 5 minutes, the session always ends between 4 and 5 minutes after the person's last action.
const RENEW_AFTER_MS = 60_000
const CHECK_EVERY_MS = 15_000
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'scroll', 'touchstart', 'wheel']

// Keeps active people signed in and signs idle people out.
//  - Active (click, key, scroll or touch): the token is renewed, so they are never thrown out mid-work.
//  - Idle for 5 minutes: signed out, tab open or not (closing the tab just stops the renewals, and the
//    backend refuses an expired refresh cookie, so coming back after 5 minutes lands on the login page).
export function useSessionKeeper() {
  const signedIn = useAuthStore((s) => Boolean(s.accessToken))
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!signedIn) return undefined

    let lastActive = Date.now()
    let issuedAt = Date.now() // when the current token was handed out
    let ending = false

    // Every new token (from a renewal, or from another request that refreshed) restarts the clock
    const unsubscribe = useAuthStore.subscribe((state, previous) => {
      if (state.accessToken && state.accessToken !== previous.accessToken) issuedAt = Date.now()
    })

    const signOut = () => {
      if (ending) return
      ending = true
      authApi
        .logout()
        .catch(() => {})
        .finally(() => {
          useAuthStore.getState().clearSession()
          queryClient.clear()
        })
    }

    const onActivity = () => {
      if (ending) return
      const now = Date.now()
      if (now - lastActive >= IDLE_LIMIT_MS) return signOut() // came back to an open tab after 5+ idle minutes
      lastActive = now
      if (now - issuedAt >= RENEW_AFTER_MS) {
        issuedAt = now // avoid firing again while this renewal is in flight (one shared request)
        refreshSession()
      }
    }

    const check = () => {
      if (!useAuthStore.getState().accessToken || ending) return
      if (Date.now() - lastActive >= IDLE_LIMIT_MS) signOut()
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible') check()
    }

    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, onActivity, { passive: true }))
    document.addEventListener('visibilitychange', onVisible)
    const timer = setInterval(check, CHECK_EVERY_MS)

    return () => {
      unsubscribe()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, onActivity))
    }
  }, [signedIn, queryClient])
}