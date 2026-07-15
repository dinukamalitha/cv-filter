import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, Decision } from '../lib/api'
import DecisionBadge from '../components/DecisionBadge'

function ScoreRow({ label, value }: { label: string; value: number }) {
  const getBarColor = (val: number) => {
    if (val >= 80) return 'from-emerald-500 to-emerald-400'
    if (val >= 30) return 'from-amber-500 to-amber-400'
    return 'from-red-500 to-red-400'
  }
  return (
    <div className="flex items-center gap-4">
      <span className="w-28 shrink-0 text-sm font-medium text-zinc-300">{label}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-zinc-800 border border-zinc-700/50">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${getBarColor(value)} transition-all duration-500`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="w-8 shrink-0 text-right font-mono text-sm font-semibold text-ink">{value}</span>
    </div>
  )
}

export default function CandidateDetailPage() {
  const { id } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const [reviewer, setReviewer] = useState('')
  const [reviewerError, setReviewerError] = useState<string | null>(null)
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
    mutationFn: (decision: Decision) => api.overrideDecision(id!, decision, reviewer.trim(), selectedEval?.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['candidate', id] }),
  })

  const handleOverride = (decision: Decision) => {
    if (!reviewer || !reviewer.trim()) {
      setReviewerError("Reviewer name is required to override the decision.")
      return
    }
    setReviewerError(null)
    overrideMutation.mutate(decision)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted">
        <svg className="mr-3 h-5 w-5 animate-spin text-accent" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        Loading candidate detail…
      </div>
    )
  }

  if (!candidate) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-rejected/20 bg-rejected/5 p-8 text-center">
        <p className="font-semibold text-rejected">Candidate not found.</p>
      </div>
    )
  }

  const extracted = candidate.extracted_data as any

  return (
    <div className="space-y-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="h-4 w-4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
        </svg>
        Back to queue
      </Link>

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-border/40 pb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {candidate.name || 'Unnamed candidate'}
          </h2>
          <p className="mt-1 text-sm font-mono text-muted">{candidate.email}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted">Status:</span>
          <DecisionBadge decision={effectiveDecision} />
        </div>
      </div>

      {/* Tabs for switching evaluations in case of multiple criteria */}
      {evaluations.length > 1 && (
        <div className="flex flex-wrap gap-2 border-b border-border/40 pb-4">
          {evaluations.map((ev) => {
            const isSelected = selectedEval?.id === ev.id
            return (
              <button
                key={ev.id}
                onClick={() => setSelectedEvalId(ev.id)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold border transition-all ${isSelected
                    ? 'bg-accent/10 border-accent/30 text-accent shadow-[0_0_12px_rgba(99,102,241,0.1)]'
                    : 'border-zinc-800 bg-surface/50 text-muted hover:text-ink hover:border-zinc-700'
                  }`}
              >
                🎯 {ev.criteria?.title || 'Criteria'} · Score: {ev.overall_score}
              </button>
            )
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Evaluation, Profile and Manual Decision Overrides */}
        <section className="lg:col-span-7 space-y-6">
          {selectedEval && (
            <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
              <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border/40 pb-4">
                <h3 className="font-semibold text-lg text-ink">
                  Evaluation for {selectedEval.criteria?.title || 'Criteria'}
                </h3>
                <span className="text-xs text-muted">
                  Evaluated on {new Date(selectedEval.evaluated_at).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>

              <div className="space-y-4">
                <ScoreRow label="Skills" value={selectedEval.scores.skills_score} />
                <ScoreRow label="Experience" value={selectedEval.scores.experience_score} />
                <ScoreRow label="Education" value={selectedEval.scores.education_score} />
                <ScoreRow label="Other" value={selectedEval.scores.other_score} />
              </div>

              {/* AI Justification text */}
              <div className="mt-8 rounded-xl border border-zinc-800 bg-paper/50 p-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-3 text-zinc-800 pointer-events-none">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-16 h-16 opacity-5">
                    <path d="M12 2.25a.75.75 0 0 1 .75.75v2.25a.75.75 0 0 1-1.5 0V3a.75.75 0 0 1 .75-.75ZM6.166 5.106a.75.75 0 0 1 1.06 0l1.59 1.59a.75.75 0 1 1-1.06 1.061l-1.59-1.59a.75.75 0 0 1 0-1.06ZM17.834 5.106a.75.75 0 0 1 0 1.06l-1.59 1.59a.75.75 0 1 1-1.061-1.06l1.59-1.59a.75.75 0 0 1 1.06 0ZM12 6.75a5.25 5.25 0 1 0 0 10.5 5.25 5.25 0 0 0 0-10.5Zm0 1.5a3.75 3.75 0 1 1 0 7.5 3.75 3.75 0 0 1 0-7.5ZM2.25 12a.75.75 0 0 1 .75-.75h2.25a.75.75 0 0 1 0 1.5H3a.75.75 0 0 1-.75-.75ZM18.75 12a.75.75 0 0 1 .75-.75H21.75a.75.75 0 0 1 0 1.5H19.5a.75.75 0 0 1-.75-.75ZM6.166 18.894a.75.75 0 0 1 0-1.06l1.59-1.59a.75.75 0 1 1 1.061 1.06l-1.59 1.59a.75.75 0 0 1-1.06 0ZM17.834 18.894a.75.75 0 0 1-1.06 0l-1.59-1.59a.75.75 0 1 1 1.06-1.061l1.59 1.59a.75.75 0 0 1 0 1.06ZM12 18.75a.75.75 0 0 1 .75.75V21.75a.75.75 0 0 1-1.5 0V19.5a.75.75 0 0 1 .75-.75Z" />
                  </svg>
                </div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted mb-2 flex items-center gap-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-accent">
                    <path d="M15.98 1.804a1 1 0 0 0-1.96 0l-.24 1.192a2.01 2.01 0 0 1-1.568 1.569l-1.192.24a1 1 0 0 0 0 1.96l1.192.24a2.01 2.01 0 0 1 1.569 1.568l.24 1.192a1 1 0 0 0 1.96 0l.24-1.192a2.01 2.01 0 0 1 1.568-1.569l1.192-.24a1 1 0 0 0 0-1.96l-1.192-.24a2.01 2.01 0 0 1-1.569-1.568l-.24-1.192ZM6.98 5.804a1 1 0 0 0-1.96 0l-.24 1.192a2.01 2.01 0 0 1-1.568 1.569l-1.192.24a1 1 0 0 0 0 1.96l1.192.24a2.01 2.01 0 0 1 1.569 1.568l.24 1.192a1 1 0 0 0 1.96 0l.24-1.192a2.01 2.01 0 0 1 1.568-1.569l1.192-.24a1 1 0 0 0 0-1.96l-1.192-.24a2.01 2.01 0 0 1-1.569-1.568l-.24-1.192ZM10.48 11.304a1 1 0 0 0-1.96 0l-.24 1.192a2.01 2.01 0 0 1-1.568 1.569l-1.192.24a1 1 0 0 0 0 1.96l1.192.24a2.01 2.01 0 0 1 1.569 1.568l.24 1.192a1 1 0 0 0 1.96 0l.24-1.192a2.01 2.01 0 0 1 1.568-1.569l1.192-.24a1 1 0 0 0 0-1.96l-1.192-.24a2.01 2.01 0 0 1-1.569-1.568l-.24-1.192Z" />
                  </svg>
                  AI Evaluation Justification
                </h4>
                <p className="text-sm leading-relaxed text-zinc-300 whitespace-pre-wrap">
                  {selectedEval.scores.justification}
                </p>
              </div>

              {selectedEval.scores.unmet_hard_requirements.length > 0 && (
                <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/5 p-4 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-red-400 flex items-center gap-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-red-500">
                      <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495ZM10 5a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 10 5Zm0 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z" clipRule="evenodd" />
                    </svg>
                    Unmet hard requirements
                  </p>
                  <ul className="mt-2 list-inside list-disc text-sm text-red-300/90 space-y-1">
                    {selectedEval.scores.unmet_hard_requirements.map((req) => (
                      <li key={req}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
            <h3 className="mb-4 font-semibold text-lg text-ink">Reviewer Override</h3>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">Your Name</label>
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  value={reviewer}
                  onChange={(e) => {
                    setReviewer(e.target.value)
                    if (e.target.value.trim()) {
                      setReviewerError(null)
                    }
                  }}
                  className={`w-full rounded-lg border bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-1 ${reviewerError
                      ? 'border-red-500/80 focus:border-red-500 focus:ring-red-500/30'
                      : 'border-border focus:border-accent focus:ring-accent'
                    }`}
                />
                {reviewerError && (
                  <p className="mt-1.5 text-xs font-semibold text-red-400">{reviewerError}</p>
                )}
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-border/40">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted mb-1">Set Decision Override:</span>
                <button
                  onClick={() => handleOverride('advance')}
                  disabled={overrideMutation.isPending}
                  className="w-full rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-4 py-2.5 text-xs font-bold text-emerald-400 transition-all hover:bg-emerald-500/10 hover:border-emerald-500/40 disabled:opacity-50"
                >
                  Mark as Qualified
                </button>
                <button
                  onClick={() => handleOverride('review')}
                  disabled={overrideMutation.isPending}
                  className="w-full rounded-lg border border-amber-500/20 bg-amber-500/5 px-4 py-2.5 text-xs font-bold text-amber-400 transition-all hover:bg-amber-500/10 hover:border-amber-500/40 disabled:opacity-50"
                >
                  Mark for Review
                </button>
                <button
                  onClick={() => handleOverride('rejected')}
                  disabled={overrideMutation.isPending}
                  className="w-full rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-2.5 text-xs font-bold text-red-400 transition-all hover:bg-red-500/10 hover:border-red-500/40 disabled:opacity-50"
                >
                  Reject Candidate
                </button>
              </div>
            </div>
          </div>

          {extracted && (
            <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
              <h3 className="mb-4 font-semibold text-lg text-ink">Extracted Candidate Profile</h3>
              <dl className="space-y-4 text-sm divide-y divide-border/40">
                <div className="pt-0">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Skills</dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {(extracted.skills || []).map((s: string) => (
                      <span key={s} className="rounded-lg bg-zinc-800 border border-zinc-700/50 px-2.5 py-1 text-xs font-medium text-zinc-300">
                        {s}
                      </span>
                    ))}
                    {(extracted.skills || []).length === 0 && (
                      <span className="text-xs italic text-muted">No skills parsed</span>
                    )}
                  </dd>
                </div>
                {extracted.objective_job_title && (
                  <div className="pt-4 flex items-center justify-between">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Objective job title</dt>
                    <dd className="font-semibold text-ink">{extracted.objective_job_title}</dd>
                  </div>
                )}
                <div className="pt-4 flex items-center justify-between">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted">Years of experience</dt>
                  <dd className="font-semibold text-ink">{extracted.years_experience ?? '—'}</dd>
                </div>
              </dl>
            </div>
          )}
        </section>

        {/* Right Column: CV Preview Panel */}
        <section className="lg:col-span-5 h-[calc(100vh-140px)] sticky top-24">
          <div className="h-full rounded-xl border border-border bg-surface overflow-hidden flex flex-col">
            <div className="border-b border-border/40 px-4 py-3 bg-paper/50 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="h-4 w-4">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                </svg>
                Resume Preview
              </span>
              <a
                href={`/api/candidates/${candidate.id}/file`}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold text-accent hover:underline flex items-center gap-1.5"
              >
                Open full file ↗
              </a>
            </div>
            <iframe
              src={`/api/candidates/${candidate.id}/file`}
              className="w-full flex-1 border-0 bg-zinc-900"
              title="CV Document Viewer"
            />
          </div>
        </section>
      </div>
    </div>
  )
}
