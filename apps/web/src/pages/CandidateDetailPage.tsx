import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, Decision } from '../lib/api'
import DecisionBadge from '../components/DecisionBadge'

function ScoreRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-32 shrink-0 text-sm text-muted">{label}</span>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper">
        <div className="h-full bg-accent" style={{ width: `${value}%` }} />
      </div>
      <span className="w-8 shrink-0 text-right font-mono text-sm">{value}</span>
    </div>
  )
}

export default function CandidateDetailPage() {
  const { id } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const [reviewer, setReviewer] = useState('')
  const [selectedEvalId, setSelectedEvalId] = useState<string | null>(null)

  const { data: candidate, isLoading } = useQuery({
    queryKey: ['candidate', id],
    queryFn: () => api.getCandidate(id!),
    enabled: !!id,
  })

  const evaluations = candidate?.evaluations || []
  const selectedEval = evaluations.find(e => e.id === selectedEvalId) || evaluations[evaluations.length - 1] || null
  const effectiveDecision = selectedEval?.reviewer_override || selectedEval?.decision || null

  const overrideMutation = useMutation({
    mutationFn: (decision: Decision) => api.overrideDecision(id!, decision, reviewer || 'unknown', selectedEval?.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['candidate', id] }),
  })

  if (isLoading) return <p className="text-muted">Loading…</p>
  if (!candidate) return <p className="text-rejected">Candidate not found.</p>

  const extracted = candidate.extracted_data as any

  return (
    <div>
      <Link to="/" className="text-sm text-muted hover:text-ink">
        ← Back to queue
      </Link>

      <div className="mt-3 flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            {candidate.name || 'Unnamed candidate'}
          </h2>
          <p className="text-muted">{candidate.email}</p>
        </div>
        <DecisionBadge decision={effectiveDecision} />
      </div>

      {/* Tabs for switching evaluations in case of multiple criteria */}
      {evaluations.length > 1 && (
        <div className="mt-6 border-b border-border flex gap-4">
          {evaluations.map((ev) => (
            <button
              key={ev.id}
              onClick={() => setSelectedEvalId(ev.id)}
              className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                selectedEval?.id === ev.id
                  ? 'border-accent text-accent'
                  : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {ev.criteria?.title || 'Criteria'} (Score: {ev.overall_score})
            </button>
          ))}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 space-y-6">
          {selectedEval && (
            <div className="rounded-lg border border-border bg-surface p-5">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold">
                  Evaluation for {selectedEval.criteria?.title || 'Criteria'}
                </h3>
                <span className="text-xs text-muted">
                  Evaluated at {new Date(selectedEval.evaluated_at).toLocaleDateString()}
                </span>
              </div>
              <div className="space-y-3">
                <ScoreRow label="Skills" value={selectedEval.scores.skills_score} />
                <ScoreRow label="Experience" value={selectedEval.scores.experience_score} />
                <ScoreRow label="Education" value={selectedEval.scores.education_score} />
                <ScoreRow label="Other" value={selectedEval.scores.other_score} />
              </div>
              <p className="mt-4 border-t border-border pt-4 text-sm leading-relaxed text-ink/80">
                {selectedEval.scores.justification}
              </p>
              {selectedEval.scores.unmet_hard_requirements.length > 0 && (
                <div className="mt-4 rounded-md border border-rejected/30 bg-[#F6E9E9] p-3">
                  <p className="text-xs font-medium text-rejected">Unmet hard requirements</p>
                  <ul className="mt-1 list-inside list-disc text-sm text-rejected">
                    {selectedEval.scores.unmet_hard_requirements.map((req) => (
                      <li key={req}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {extracted && (
            <div className="rounded-lg border border-border bg-surface p-5">
              <h3 className="mb-3 font-semibold">Extracted profile</h3>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-muted">Skills</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {(extracted.skills || []).map((s: string) => (
                      <span key={s} className="rounded-full bg-paper px-2 py-0.5 text-xs">
                        {s}
                      </span>
                    ))}
                  </dd>
                </div>
                {extracted.objective_job_title && (
                  <div>
                    <dt className="text-muted">Extracted job title</dt>
                    <dd className="font-medium text-ink">{extracted.objective_job_title}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-muted">Years of experience</dt>
                  <dd>{extracted.years_experience ?? '—'}</dd>
                </div>
              </dl>
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <div className="rounded-lg border border-border bg-surface p-5">
            <h3 className="mb-3 font-semibold">
              Reviewer override {selectedEval && `(${selectedEval.criteria?.title || 'Criteria'})`}
            </h3>
            <input
              type="text"
              placeholder="Your name"
              value={reviewer}
              onChange={(e) => setReviewer(e.target.value)}
              className="mb-3 w-full rounded-md border border-border px-3 py-1.5 text-sm"
            />
            <div className="flex flex-col gap-2">
              {(['advance', 'review', 'rejected'] as Decision[]).map((d) => (
                <button
                  key={d}
                  onClick={() => overrideMutation.mutate(d)}
                  disabled={overrideMutation.isPending}
                  className="rounded-md border border-border px-3 py-1.5 text-sm capitalize hover:border-ink disabled:opacity-50"
                >
                  Set to {d}
                </button>
              ))}
            </div>
          </div>

          <a
            href={`/api/candidates/${candidate.id}/file`}
            target="_blank"
            rel="noreferrer"
            className="block rounded-lg border border-border bg-surface p-5 text-center text-sm font-medium hover:border-ink"
          >
            View original CV file
          </a>
        </aside>
      </div>
    </div>
  )
}
