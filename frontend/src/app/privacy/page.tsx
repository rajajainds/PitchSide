import type { Metadata } from 'next'
import Link from 'next/link'
import { SiteHeader } from '@/components/SiteHeader'

export const metadata: Metadata = {
  title: 'Privacy Policy — PitchSide',
  description: 'How PitchSide collects, uses, and protects your account and match activity data.',
}

export default function PrivacyPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-kb-bg text-kb-text">
      <SiteHeader />

      <main
        id="main-content"
        className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-3 py-6 sm:px-6 lg:px-8"
      >
        <div className="rounded-2xl border border-kb-border bg-kb-card p-5 shadow-xs sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wide text-kb-primary">Legal</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-kb-text sm:text-3xl">
            Privacy Policy
          </h1>
          <p className="mt-1 text-xs text-kb-muted">Last updated: December 25, 2026</p>

          <div className="mt-6 space-y-5 text-sm leading-relaxed text-kb-text">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-kb-text">1. Information We Collect</h2>
              <p className="text-kb-muted">
                You can browse live cricket scores, schedules, team squads, player profiles, and
                rankings on PitchSide without signing in. When you choose to create an account via
                Email OTP or Continue with Google, we store your email address, display name, and
                account role in our PostgreSQL database.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-kb-text">2. How We Use Your Data</h2>
              <ul className="list-disc space-y-1 pl-5 text-kb-muted">
                <li>Authenticate your session using a signed JWT stored in your browser.</li>
                <li>Save and score your over predictions on the match leaderboard.</li>
                <li>Display your display name alongside messages you post in live fan chat.</li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-kb-text">3. Third-Party Services</h2>
              <p className="text-kb-muted">
                If you sign in with Google, Google Identity Services provides a verified ID token
                containing only your basic profile (email and name). Live cricket scores and match
                statistics are fetched server-side from Sportmonks Cricket API v2.0. We do not sell
                or share your personal information with advertisers or third-party data brokers.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-kb-text">4. Data Security &amp; Deletion</h2>
              <p className="text-kb-muted">
                Passwords and internal credential records are protected with salted scrypt hashes,
                and traffic is encrypted over HTTPS. To request deletion of your account or chat
                history, contact{' '}
                <a
                  href="mailto:rajajainds@gmail.com"
                  className="font-semibold text-kb-primary hover:underline"
                >
                  rajajainds@gmail.com
                </a>
                .
              </p>
            </section>
          </div>

          <div className="mt-8 border-t border-kb-border pt-4">
            <Link href="/" className="text-sm font-semibold text-kb-primary hover:underline">
              ← Back to PitchSide Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
