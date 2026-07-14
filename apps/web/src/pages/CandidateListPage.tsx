import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api, Decision } from '../lib/api'
import DecisionBadge from '../components/DecisionBadge'

const FILTERS: { label: string; value: Decision | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Advance', value: 'advance' },
  { label: 'Needs review', value: 'review' },
  { label: 'Rejected', value: 'rejected' },
]

export default function CandidateListPage() {
  const [filter, setFilter] = useState<Decision | 'all'>('all')

  const { data, isLoading, isError } = useQuery({
    queryKey: ['candidates', filter],
    queryFn: () => api.listCandidates(filter === 'all' ? {} : { decision: filter }),
  })

  return (
    <div>
      <div className="mb-6 flex items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-full border px-3 py-1 text-sm transition-colors ${
              filter === f.value
                ? 'border-ink bg-ink text-white'
                : 'border-border bg-surface text-muted hover:text-ink'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isLoading && <p className="text-muted">Loading candidates…</p>}
      {isError && (
        <p className="text-rejected">
          Couldn't load candidates. Check that the API is running.
        </p>
      )}

      {data && data.length === 0 && (
        <div className="rounded-lg border border-dashed border-border bg-surface p-10 text-center">
          <p className="font-medium">No candidates yet</p>
          <p className="mt-1 text-sm text-muted">
            New CVs picked up from the inbox will appear here once processed.
          </p>
        </div>
      )}

      {data && data.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-paper text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Candidate</th>
                <th className="px-4 py-3 font-medium">Received</th>
                <th className="px-4 py-3 font-medium">Evaluations</th>
                <th className="px-4 py-3 font-medium">Latest Score</th>
                <th className="px-4 py-3 font-medium">Latest Decision</th>
              </tr>
            </thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.id} className="border-b border-border last:border-0 hover:bg-paper">
                  <td className="px-4 py-3">
                    <Link to={`/candidates/${c.id}`} className="font-medium hover:text-accent">
                      {c.name || 'Unnamed candidate'}
                    </Link>
                    <div className="text-xs text-muted">{c.email || 'no email extracted'}</div>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {new Date(c.received_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-2">
                      {c.evaluations && c.evaluations.length > 0 ? (
                        c.evaluations.map((ev) => (
                          <div key={ev.title} className="flex items-center gap-2">
                            <span className="font-semibold text-xs text-ink bg-paper px-2 py-0.5 rounded border border-border">
                              {ev.title}
                            </span>
                            <span className="font-mono text-xs text-muted">{ev.overall_score}</span>
                            <DecisionBadge decision={ev.decision} />
                          </div>
                        ))
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {c.overall_score !== null ? c.overall_score : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <DecisionBadge decision={c.decision} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
