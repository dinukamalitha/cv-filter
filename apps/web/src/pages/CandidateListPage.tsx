import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, Decision } from '../lib/api'
import DecisionBadge from '../components/DecisionBadge'

const FILTERS: { label: string; value: Decision | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Qualified', value: 'advance' },
  { label: 'Needs review', value: 'review' },
  { label: 'Rejected', value: 'rejected' },
]

function StatCard({
  label,
  value,
  icon,
  bgColor,
  textColor,
}: {
  label: string
  value: number
  icon: React.ReactNode
  bgColor: string
  textColor: string
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-zinc-700 hover:shadow-md">
      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</span>
        <h3 className="mt-2 text-3xl font-bold tracking-tight text-ink">{value}</h3>
      </div>
      <div className={`rounded-xl p-3 ${bgColor} ${textColor} border border-white/5`}>
        {icon}
      </div>
    </div>
  )
}

export default function CandidateListPage() {
  const [filter, setFilter] = useState<Decision | 'all'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 5

  const { data: allCandidates = [], isLoading, isError } = useQuery({
    queryKey: ['candidates'],
    queryFn: () => api.listCandidates({}),
  })

  const totalCount = allCandidates.length
  const advanceCount = allCandidates.filter((c) => c.decision === 'advance').length
  const reviewCount = allCandidates.filter((c) => c.decision === 'review').length
  const rejectedCount = allCandidates.filter((c) => c.decision === 'rejected').length

  const filteredCandidates =
    filter === 'all'
      ? allCandidates
      : allCandidates.filter((c) => c.decision === filter)

  const totalPages = Math.ceil(filteredCandidates.length / pageSize) || 1
  const paginatedCandidates = filteredCandidates.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  )

  const getScoreBadgeClass = (score: number | null) => {
    if (score === null) return 'text-zinc-500 bg-zinc-500/10 border-zinc-700/50'
    if (score >= 80) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
    if (score >= 30) return 'text-amber-400 bg-amber-500/10 border-amber-500/20'
    return 'text-red-400 bg-red-500/10 border-red-500/20'
  }

  return (
    <div className="space-y-8">
      {/* Title section */}
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Candidates Queue</h2>
        <p className="mt-1.5 text-sm text-muted">
          Review, filter, and override automatic AI evaluations of applicant resumes.
        </p>
      </div>

      {/* Dashboard Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Candidates"
          value={totalCount}
          bgColor="bg-indigo-500/10"
          textColor="text-indigo-400"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.109A11.386 11.386 0 0 1 10.089 21c-2.331 0-4.512-.647-6.366-1.773a3.25 3.25 0 0 1-2.905-2.905m3.74 3.018c.026-.03.026-.05.026-.08v-.026c0-3.007 2.446-5.5 5.5-5.5.99 0 1.932.25 2.758.707m-2.758-5.707a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            </svg>
          }
        />
        <StatCard
          label="Qualified"
          value={advanceCount}
          bgColor="bg-emerald-500/10"
          textColor="text-emerald-400"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 0 1-1.043 3.296 3.745 3.745 0 0 1-3.296 1.043A3.745 3.745 0 0 1 12 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 0 1-3.296-1.043 3.745 3.745 0 0 1-1.043-3.296A3.745 3.745 0 0 1 3 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 0 1 1.043-3.296 3.746 3.746 0 0 1 3.296-1.043A3.746 3.746 0 0 1 12 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 0 1 3.296 1.043 3.746 3.746 0 0 1 1.043 3.296A3.745 3.745 0 0 1 21 12Z" />
            </svg>
          }
        />
        <StatCard
          label="Needs Review"
          value={reviewCount}
          bgColor="bg-amber-500/10"
          textColor="text-amber-400"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.602 10.602Z" />
            </svg>
          }
        />
        <StatCard
          label="Rejected"
          value={rejectedCount}
          bgColor="bg-red-500/10"
          textColor="text-red-400"
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="m9.75 9.75 4.5 4.5m0-4.5-4.5 4.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
          }
        />
      </div>

      {/* Filter and Content Controls */}
      <div className="flex items-center justify-center border-t border-border/40 pt-4">
        <div className="flex items-center gap-1.5 rounded-full border border-border bg-surface p-1 shadow-sm">
          {FILTERS.map((f) => {
            const isActive = filter === f.value
            return (
              <button
                key={f.value}
                onClick={() => {
                  setFilter(f.value)
                  setCurrentPage(1)
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-accent text-white shadow-md shadow-accent/20'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* States */}
      {isLoading && (
        <div className="flex items-center justify-center py-20 text-muted">
          <svg className="mr-3 h-5 w-5 animate-spin text-accent" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          Loading candidates…
        </div>
      )}
      {isError && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-rejected/20 bg-rejected/5 p-8 text-center">
          <p className="font-semibold text-rejected">Couldn't load candidates.</p>
          <p className="mt-1 text-sm text-muted">Check that the API server is up and running.</p>
        </div>
      )}

      {/* Table grid */}
      {!isLoading && !isError && filteredCandidates.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-surface p-12 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800 border border-zinc-700 text-muted">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-6 w-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
            </svg>
          </div>
          <h3 className="mt-4 font-semibold text-ink">No candidates found</h3>
          <p className="mt-1.5 text-sm text-muted max-w-md mx-auto">
            No candidates match the selected filter. Resumes picked up from the inbox will appear here once processed.
          </p>
        </div>
      )}

      {!isLoading && !isError && filteredCandidates.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-border/80 bg-paper/50 text-xs font-semibold uppercase tracking-wider text-muted">
                  <th className="px-5 py-4">Candidate</th>
                  <th className="px-5 py-4">Received</th>
                  <th className="px-5 py-4">Criteria Evaluations</th>
                  <th className="px-5 py-4 text-center">Score</th>
                  <th className="px-5 py-4 text-center">Reviewer</th>
                  <th className="px-5 py-4 text-right">Latest Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {paginatedCandidates.map((c) => (
                  <tr key={c.id} className="transition-colors hover:bg-paper/40 group">
                    <td className="px-5 py-4">
                      <div className="flex flex-col">
                        <Link
                          to={`/candidates/${c.id}`}
                          className="font-semibold text-ink hover:text-accent transition-colors group-hover:underline decoration-accent underline-offset-4"
                        >
                          {c.name || 'Unnamed candidate'}
                        </Link>
                        <span className="mt-0.5 text-xs text-muted font-mono">{c.email || 'no email extracted'}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-muted whitespace-nowrap">
                      {new Date(c.received_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2">
                        {c.evaluations && c.evaluations.length > 0 ? (
                          c.evaluations.map((ev) => (
                            <div
                              key={ev.title}
                              className="inline-flex items-center rounded-lg border border-border bg-paper/80 px-2.5 py-1 text-xs"
                            >
                              <span className="font-semibold text-zinc-300">{ev.title}</span>
                            </div>
                          ))
                        ) : (
                          <span className="text-xs italic text-muted">No evaluations</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      {c.overall_score !== null ? (
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-mono font-bold ${getScoreBadgeClass(c.overall_score)}`}>
                          {c.overall_score}
                        </span>
                      ) : (
                        <span className="text-muted font-mono">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-center whitespace-nowrap text-xs text-muted font-semibold">
                      {c.reviewer || '—'}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <DecisionBadge decision={c.decision} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border bg-paper/30 px-5 py-4 text-xs">
              <div className="text-muted font-medium">
                Showing <span className="font-semibold text-ink">{(currentPage - 1) * pageSize + 1}</span> to{' '}
                <span className="font-semibold text-ink">
                  {Math.min(currentPage * pageSize, filteredCandidates.length)}
                </span>{' '}
                of <span className="font-semibold text-ink">{filteredCandidates.length}</span> candidates
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                  className="rounded-lg border border-border bg-surface px-3 py-1.5 font-semibold text-ink hover:bg-paper disabled:opacity-40 transition-colors"
                >
                  Previous
                </button>
                <span className="font-semibold text-muted font-mono">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="rounded-lg border border-border bg-surface px-3 py-1.5 font-semibold text-ink hover:bg-paper disabled:opacity-40 transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

