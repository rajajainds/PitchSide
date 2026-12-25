'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, Calendar, Radio, RefreshCw, Trophy, Users } from 'lucide-react'
import {
  ApiClientError,
  getCricketLive,
  getCricketResults,
  getCricketSeries,
  getCricketUpcoming,
} from '@/lib/api'
import { formatIstDateTime } from '@/lib/cricket-format'
import type { LeagueDto, RealFixtureSummaryDto } from '@/lib/types'
import {
  LiveMatchCard,
  MatchSection,
  ResultMatchCard,
  SeriesCard,
  UpcomingMatchCard,
} from './MatchCards'
import { HorizontalSlider } from './HorizontalSlider'
import { SiteHeader } from './SiteHeader'

interface SectionState<T> {
  items: T[]
  loading: boolean
  error: string | null
}

const initial = <T,>(): SectionState<T> => ({ items: [], loading: true, error: null })

export function HomeDashboard() {
  const [live, setLive] = useState<SectionState<RealFixtureSummaryDto>>(initial)
  const [results, setResults] = useState<SectionState<RealFixtureSummaryDto>>(initial)
  const [upcoming, setUpcoming] = useState<SectionState<RealFixtureSummaryDto>>(initial)
  const [series, setSeries] = useState<SectionState<LeagueDto>>(initial)
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  const loadAll = useCallback(async () => {
    setLive((s) => ({ ...s, loading: true, error: null }))
    setResults((s) => ({ ...s, loading: true, error: null }))
    setUpcoming((s) => ({ ...s, loading: true, error: null }))
    setSeries((s) => ({ ...s, loading: true, error: null }))

    const [liveRes, resultsRes, upcomingRes, seriesRes] = await Promise.allSettled([
      getCricketLive(),
      getCricketResults({ limit: 6 }),
      getCricketUpcoming({ limit: 6 }),
      getCricketSeries(),
    ])

    if (liveRes.status === 'fulfilled') {
      setLive({
        items: liveRes.value.matches,
        loading: false,
        error: liveRes.value.error ?? null,
      })
      setUpdatedAt(liveRes.value.updatedAt)
    } else {
      setLive({
        items: [],
        loading: false,
        error: liveRes.reason instanceof ApiClientError ? liveRes.reason.message : 'Unable to load live matches.',
      })
    }

    if (resultsRes.status === 'fulfilled') {
      setResults({
        items: resultsRes.value.matches,
        loading: false,
        error: resultsRes.value.error ?? null,
      })
    } else {
      setResults({
        items: [],
        loading: false,
        error: resultsRes.reason instanceof ApiClientError ? resultsRes.reason.message : 'Unable to load recent results.',
      })
    }

    if (upcomingRes.status === 'fulfilled') {
      setUpcoming({
        items: upcomingRes.value.matches,
        loading: false,
        error: upcomingRes.value.error ?? null,
      })
    } else {
      setUpcoming({
        items: [],
        loading: false,
        error: upcomingRes.reason instanceof ApiClientError ? upcomingRes.reason.message : 'Unable to load upcoming fixtures.',
      })
    }

    if (seriesRes.status === 'fulfilled') {
      setSeries({
        items: seriesRes.value.series,
        loading: false,
        error: seriesRes.value.error ?? null,
      })
    } else {
      setSeries({
        items: [],
        loading: false,
        error: seriesRes.reason instanceof ApiClientError ? seriesRes.reason.message : 'Unable to load series.',
      })
    }
  }, [])

  useEffect(() => {
    void loadAll()
    const tick = setInterval(() => setNowMs(Date.now()), 60_000)
    return () => clearInterval(tick)
  }, [loadAll])

  const anyLoading = live.loading || results.loading || upcoming.loading || series.loading
  const sortedSeries = [...series.items].sort((a, b) => {
    const aRank = a.type === 'league' ? 0 : 1
    const bRank = b.type === 'league' ? 0 : 1
    return aRank - bRank
  })

  return (
    <div className="flex min-h-dvh flex-col bg-kb-bg text-kb-text">
      <SiteHeader />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-3 py-4 sm:px-6 sm:py-5 lg:space-y-7 lg:px-8"
      >
        {/* Hero + Desktop quick overview */}
        <section className="rounded-2xl border border-kb-border bg-gradient-to-br from-kb-surface via-kb-surface/80 to-kb-card p-4 shadow-xs sm:p-5 lg:grid lg:grid-cols-12 lg:items-center lg:gap-8 lg:px-6 lg:py-5">
          <div className="min-w-0 lg:col-span-7">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-kb-border bg-kb-card px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-kb-primary">
              <Radio className="h-3 w-3" aria-hidden="true" />
              Live Match Intelligence
            </div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-kb-text sm:text-3xl">
              Real-Time Cricket Intelligence
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-kb-muted">
              Verified Sportmonks scores, results, upcoming IST fixtures, and interactive match-day chat, predictions, and Ask.
            </p>
            {updatedAt ? (
              <p className="mt-2 text-[11px] font-medium text-kb-muted">
                Last updated: {formatIstDateTime(updatedAt)}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Link
                href="/live"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-kb-btn px-4 text-sm font-bold text-white shadow-xs transition-colors hover:bg-kb-btn-hover"
              >
                <Radio className="h-4 w-4" aria-hidden="true" />
                Open Live Hub
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                disabled={anyLoading}
                onClick={() => void loadAll()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-kb-border bg-kb-card px-3.5 text-sm font-semibold text-kb-text transition-colors hover:bg-kb-bg disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${anyLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                Refresh
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:col-span-5 lg:mt-0 lg:grid-cols-2">
            <Link
              href="/live"
              className="rounded-xl border border-kb-border bg-kb-card/90 p-3 transition-colors hover:border-kb-primary"
            >
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-kb-muted">
                <Radio className="h-3.5 w-3.5 text-red-500" aria-hidden="true" />
                In Play
              </p>
              <p className="mt-1 text-xl font-extrabold tabular-nums text-kb-text">{live.items.length}</p>
            </Link>
            <Link
              href="/upcoming"
              className="rounded-xl border border-kb-border bg-kb-card/90 p-3 transition-colors hover:border-kb-primary"
            >
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-kb-muted">
                <Calendar className="h-3.5 w-3.5 text-kb-primary" aria-hidden="true" />
                Upcoming
              </p>
              <p className="mt-1 text-xl font-extrabold tabular-nums text-kb-text">{upcoming.items.length}</p>
            </Link>
            <Link
              href="/series"
              className="rounded-xl border border-kb-border bg-kb-card/90 p-3 transition-colors hover:border-kb-primary"
            >
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-kb-muted">
                <Trophy className="h-3.5 w-3.5 text-kb-primary" aria-hidden="true" />
                Series
              </p>
              <p className="mt-1 text-xl font-extrabold tabular-nums text-kb-text">{sortedSeries.length}</p>
            </Link>
            <Link
              href="/rankings"
              className="rounded-xl border border-kb-border bg-kb-card/90 p-3 transition-colors hover:border-kb-primary"
            >
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-kb-muted">
                <Users className="h-3.5 w-3.5 text-kb-primary" aria-hidden="true" />
                Rankings
              </p>
              <p className="mt-1 text-sm font-bold text-kb-primary">ICC &amp; Players →</p>
            </Link>
          </div>
        </section>

        {/* A. Live Matches */}
        <MatchSection
          id="section-live"
          title="Live Matches"
          subtitle="Verified in-play fixtures from Sportmonks"
          viewAllHref="/live"
          loading={live.loading}
          error={live.error}
          onRetry={() => void loadAll()}
          compactEmpty
          emptyTitle="No matches are live right now"
          emptyDescription="When a supported match is in play, it appears here automatically."
          emptyAction={
            <Link
              href="/live"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-kb-btn px-3.5 text-xs font-bold text-white hover:bg-kb-btn-hover"
            >
              Go to Interactive Live Hub
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        >
          {live.items.length > 0 ? (
            <HorizontalSlider ariaLabel="Live matches slider">
              {live.items.map((m) => (
                <div key={m.id} className="w-[85vw] max-w-[320px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                  <LiveMatchCard match={m} />
                </div>
              ))}
            </HorizontalSlider>
          ) : null}
        </MatchSection>

        {/* B. Recent Results */}
        <MatchSection
          id="section-results"
          title="Recent Results"
          subtitle="Latest completed matches"
          viewAllHref="/results"
          loading={results.loading}
          error={results.error}
          onRetry={() => void loadAll()}
          emptyTitle="No recent results available"
          emptyDescription="Completed matches will appear here once returned by Sportmonks."
        >
          {results.items.length > 0 ? (
            <HorizontalSlider ariaLabel="Recent results slider">
              {results.items.map((m) => (
                <div key={m.id} className="w-[85vw] max-w-[320px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                  <ResultMatchCard match={m} />
                </div>
              ))}
            </HorizontalSlider>
          ) : null}
        </MatchSection>

        {/* C. Upcoming Fixtures */}
        <MatchSection
          id="section-upcoming"
          title="Upcoming Fixtures"
          subtitle="Scheduled start times in Asia/Kolkata (IST)"
          viewAllHref="/upcoming"
          loading={upcoming.loading}
          error={upcoming.error}
          onRetry={() => void loadAll()}
          emptyTitle="No upcoming fixtures scheduled"
          emptyDescription="Upcoming matches will appear here once scheduled in your Sportmonks plan."
        >
          {upcoming.items.length > 0 ? (
            <HorizontalSlider ariaLabel="Upcoming fixtures slider">
              {upcoming.items.map((m) => (
                <div key={m.id} className="w-[85vw] max-w-[320px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                  <UpcomingMatchCard match={m} nowMs={nowMs} />
                </div>
              ))}
            </HorizontalSlider>
          ) : null}
        </MatchSection>

        {/* D. Featured Series */}
        <MatchSection
          id="section-series"
          title="Featured Series"
          subtitle="Leagues and competitions included in your Sportmonks plan"
          viewAllHref="/series"
          loading={series.loading}
          error={series.error}
          onRetry={() => void loadAll()}
          emptyTitle="No series available"
          emptyDescription="Competitions returned by Sportmonks will appear here."
        >
          {sortedSeries.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sortedSeries.map((s) => (
                <SeriesCard key={s.id} series={s} />
              ))}
            </div>
          ) : null}
        </MatchSection>
      </main>

      <footer className="border-t border-kb-border bg-kb-surface/40 py-5 text-center text-xs text-kb-muted">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-x-3 gap-y-1 px-3 sm:px-6 lg:px-8">
          <span>PitchSide · Real cricket data powered by Sportmonks API v2.0</span>
          <span aria-hidden="true">·</span>
          <Link href="/privacy" className="font-semibold text-kb-primary hover:underline">
            Privacy Policy
          </Link>
        </div>
      </footer>
    </div>
  )
}
