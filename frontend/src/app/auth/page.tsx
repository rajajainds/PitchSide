'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { AlertCircle, ArrowLeft, KeyRound, Loader2, Mail } from 'lucide-react'
import { ThemeToggle } from '@/components/ThemeToggle'
import { PitchSideLogo, PitchSideMark } from '@/components/PitchSideLogo'
import { ApiClientError, googleLogin, requestEmailOtp, verifyEmailOtp } from '@/lib/api'
import { useAuth } from '@/lib/auth'
import { GOOGLE_CLIENT_ID } from '@/lib/config'

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string
            callback: (response: { credential?: string }) => void
            auto_select?: boolean
          }) => void
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black'
              size?: 'large' | 'medium' | 'small'
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
              shape?: 'rectangular' | 'pill' | 'circle' | 'square'
              width?: number
            },
          ) => void
        }
      }
    }
  }
}

function GoogleGlyph() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.62H1.29A11.99 11.99 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A11.99 11.99 0 0 0 1.29 6.62l3.99 3.09C6.23 6.86 8.88 4.75 12 4.75Z"
      />
    </svg>
  )
}

export default function AuthPage() {
  const router = useRouter()
  const { setSession } = useAuth()
  const gisContainerRef = useRef<HTMLDivElement | null>(null)

  const [step, setStep] = useState<'email' | 'otp'>('email')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [otp, setOtp] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [gisReady, setGisReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault()
    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Enter a valid email address.')
      return
    }
    setSubmitting(true)
    setError(null)
    setInfo(null)
    try {
      const res = await requestEmailOtp({
        email: trimmedEmail,
        name: name.trim() || undefined,
      })
      setInfo(res.message)
      setStep('otp')
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message)
      } else {
        setError('Could not send OTP. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault()
    const trimmedOtp = otp.trim()
    if (!trimmedOtp) {
      setError('Enter the verification code.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      const auth = await verifyEmailOtp({
        email: email.trim(),
        otp: trimmedOtp,
        name: name.trim() || undefined,
      })
      setSession(auth)
      router.push('/')
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message)
      } else {
        setError('Verification failed. Please check your code and try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleCredential = useCallback(
    async (credential?: string) => {
      if (!credential) {
        setError('Google did not return a sign-in token. Please try again.')
        return
      }
      setSubmitting(true)
      setError(null)
      try {
        const auth = await googleLogin({ idToken: credential })
        setSession(auth)
        router.push('/')
      } catch (err) {
        if (err instanceof ApiClientError) {
          setError(err.message)
        } else {
          setError('Could not complete Google sign-in. Please try again.')
        }
      } finally {
        setSubmitting(false)
      }
    },
    [router, setSession],
  )

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return

    let cancelled = false
    const renderGoogleButton = () => {
      if (cancelled || !window.google?.accounts?.id || !gisContainerRef.current) return
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (res) => {
          void handleCredential(res.credential)
        },
      })
      gisContainerRef.current.innerHTML = ''
      const width = Math.min(340, Math.max(240, gisContainerRef.current.clientWidth || 300))
      window.google.accounts.id.renderButton(gisContainerRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width,
      })
      setGisReady(true)
    }

    if (window.google?.accounts?.id) {
      renderGoogleButton()
      return
    }

    const existing = document.getElementById('google-gsi-client') as HTMLScriptElement | null
    if (existing) {
      existing.addEventListener('load', renderGoogleButton)
      return () => {
        cancelled = true
        existing.removeEventListener('load', renderGoogleButton)
      }
    }

    const script = document.createElement('script')
    script.id = 'google-gsi-client'
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = renderGoogleButton
    script.onerror = () => {
      if (!cancelled) {
        setError('Could not load Google Sign-In. Check your connection and refresh.')
      }
    }
    document.head.appendChild(script)

    return () => {
      cancelled = true
    }
  }, [handleCredential])

  const handleFallbackClick = () => {
    if (!GOOGLE_CLIENT_ID) {
      setError(
        'Google sign-in is not configured yet. Add NEXT_PUBLIC_GOOGLE_CLIENT_ID to frontend/.env.local and GOOGLE_CLIENT_ID to backend/.env.',
      )
      return
    }
    setError('Google Sign-In is still loading. Please try again in a moment.')
  }

  return (
    <div className="flex min-h-dvh flex-col bg-kb-bg text-kb-text">
      <header className="border-b border-kb-border bg-kb-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-4 py-3">
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-kb-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Home
          </Link>
          <div className="flex items-center gap-2">
            <PitchSideLogo size={20} textClassName="text-xs" />
            <ThemeToggle className="!min-h-[34px] !min-w-[34px]" />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8"
      >
        <div className="rounded-2xl border border-kb-border bg-kb-card p-6 text-center shadow-sm">
          <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-kb-surface">
            <PitchSideMark size={28} />
          </div>
          <h1 className="text-xl font-extrabold text-kb-text">Continue to PitchSide</h1>
          <p className="mt-1.5 text-sm text-kb-muted">
            Sign in with your email and OTP or Google to predict overs, join fan chat, and ask the match.
          </p>

          {step === 'email' ? (
            <form onSubmit={handleRequestOtp} className="mt-5 space-y-3 text-left">
              <div>
                <label htmlFor="otp-email" className="block text-xs font-semibold text-kb-text">
                  Email
                </label>
                <div className="relative mt-1">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-kb-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="otp-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="min-h-[44px] w-full rounded-lg border border-kb-border bg-kb-bg py-2 pr-3 pl-9 text-sm text-kb-text placeholder:text-kb-muted focus:border-kb-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="otp-name" className="block text-xs font-semibold text-kb-text">
                  Display name <span className="font-normal text-kb-muted">(optional)</span>
                </label>
                <input
                  id="otp-name"
                  type="text"
                  maxLength={80}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="How you appear on the leaderboard"
                  className="mt-1 min-h-[44px] w-full rounded-lg border border-kb-border bg-kb-bg px-3 py-2 text-sm text-kb-text placeholder:text-kb-muted focus:border-kb-primary focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-kb-btn px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-kb-btn-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kb-primary disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                <span>Send OTP</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-3 text-left">
              <div className="flex items-center justify-between rounded-lg border border-kb-border bg-kb-surface px-3 py-2 text-xs">
                <span className="truncate text-kb-text">{email.trim()}</span>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email')
                    setOtp('')
                    setError(null)
                    setInfo(null)
                  }}
                  className="ml-2 shrink-0 font-semibold text-kb-primary hover:underline"
                >
                  Change
                </button>
              </div>

              <div>
                <label htmlFor="otp-code" className="block text-xs font-semibold text-kb-text">
                  6-digit OTP
                </label>
                <div className="relative mt-1">
                  <KeyRound
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-kb-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="otp-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={9}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="min-h-[44px] w-full rounded-lg border border-kb-border bg-kb-bg py-2 pr-3 pl-9 text-sm tracking-widest text-kb-text placeholder:tracking-normal placeholder:text-kb-muted focus:border-kb-primary focus:outline-none"
                  />
                </div>
                {info ? <p className="mt-1 text-xs text-kb-muted">{info}</p> : null}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-kb-btn px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-kb-btn-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kb-primary disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                <span>Verify &amp; Continue</span>
              </button>
            </form>
          )}

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-kb-border" />
            <span className="text-xs font-semibold uppercase tracking-wider text-kb-muted">or</span>
            <div className="h-px flex-1 bg-kb-border" />
          </div>

          <div className="flex flex-col items-center gap-3">
            {/* Official Google Identity Services button mounts here when GOOGLE_CLIENT_ID is set */}
            {GOOGLE_CLIENT_ID ? (
              <div
                ref={gisContainerRef}
                className="flex min-h-[44px] w-full justify-center"
                data-testid="google-signin-container"
              />
            ) : null}

            {/* Accessible fallback button shown when Client ID isn't set or GIS hasn't mounted */}
            {!GOOGLE_CLIENT_ID || !gisReady ? (
              <button
                type="button"
                disabled={submitting}
                onClick={handleFallbackClick}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-3 rounded-lg border border-kb-border bg-kb-card px-4 py-2.5 text-sm font-semibold text-kb-text shadow-xs transition-colors hover:bg-kb-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kb-primary disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-5 w-5 animate-spin text-kb-primary" aria-hidden="true" />
                ) : (
                  <GoogleGlyph />
                )}
                <span>{submitting ? 'Signing in with Google…' : 'Continue with Google'}</span>
              </button>
            ) : null}

            {submitting && gisReady ? (
              <p className="inline-flex items-center gap-2 text-sm font-medium text-kb-muted" role="status">
                <Loader2 className="h-4 w-4 animate-spin text-kb-primary" aria-hidden="true" />
                Verifying your Google account…
              </p>
            ) : null}

            {error ? (
              <div
                role="alert"
                className="flex w-full items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-left text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-300" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}
          </div>

          <p className="mt-6 text-xs text-kb-muted">
            New accounts start as fans. Anonymous viewers can still follow the live scoreboard and
            ball feed without signing in.{' '}
            <Link href="/privacy" className="font-semibold text-kb-primary hover:underline">
              Privacy Policy
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
