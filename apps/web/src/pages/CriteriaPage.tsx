import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, JobCriteriaConfig } from '../lib/api'

const EMPTY: JobCriteriaConfig = {
  title: '',
  required_skills: [],
  preferred_skills: [],
  min_years_experience: 0,
  required_education_level: null,
  hard_requirements: [],
  weight_skills: 0.4,
  weight_experience: 0.3,
  weight_education: 0.15,
  weight_other: 0.15,
  advance_threshold: 80,
  review_threshold: 30,
}

function ListField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string[]
  onChange: (v: string[]) => void
  placeholder: string
}) {
  const [raw, setRaw] = useState(() => value.join(', '))

  // Sync display value when the parent resets or changes the field
  useEffect(() => {
    setRaw(value.join(', '))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(value)])

  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">{label}</label>
      <input
        type="text"
        placeholder={placeholder}
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        onBlur={() =>
          onChange(
            raw
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          )
        }
        className="w-full rounded-lg border border-border bg-paper px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
      />
      <p className="mt-1 text-[10px] text-muted font-mono">Comma-separated values</p>
    </div>
  )
}

export default function CriteriaPage() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<JobCriteriaConfig>(EMPTY)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [resetKey, setResetKey] = useState(0)

  const { data: criteriaList } = useQuery({
    queryKey: ['criteria'],
    queryFn: () => api.listCriteria(),
  })

  const submitMutation = useMutation({
    mutationFn: () => {
      if (editingId) {
        return api.updateCriteria(editingId, form)
      } else {
        return api.createCriteria(form)
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['criteria'] })
      setForm(EMPTY)
      setEditingId(null)
      setResetKey((k) => k + 1)
    },
  })

  const weightsSum =
    Number(form.weight_skills) +
    Number(form.weight_experience) +
    Number(form.weight_education) +
    Number(form.weight_other)

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      {/* Active criteria sets */}
      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink">Active Criteria Sets</h2>
          <p className="mt-1 text-xs text-muted">
            These templates guide the AI when evaluating incoming application CVs.
          </p>
        </div>
        
        <div className="space-y-4">
          {criteriaList?.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-border bg-surface p-5 shadow-sm transition-all duration-300 hover:border-zinc-700"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-bold text-base text-ink">{c.config.title}</h3>
                  <p className="mt-0.5 text-[10px] text-muted font-mono">ID: {c.id.substring(0, 8)}...</p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setForm(c.config)
                      setEditingId(c.id)
                    }}
                    className="rounded-lg border border-indigo-500/20 bg-indigo-500/5 px-2.5 py-1 text-xs font-semibold text-indigo-400 hover:bg-indigo-500/10 hover:border-indigo-500/40 transition-all"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() =>
                      api.deactivateCriteria(c.id).then(() =>
                        queryClient.invalidateQueries({ queryKey: ['criteria'] }),
                      )
                    }
                    className="rounded-lg border border-red-500/20 bg-red-500/5 px-2.5 py-1 text-xs font-semibold text-red-400 hover:bg-red-500/10 hover:border-red-500/40 transition-all"
                  >
                    Deactivate
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 text-xs border-t border-border/40 pt-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-muted font-semibold w-24 shrink-0">Required Skills:</span>
                  <span className="text-zinc-200">
                    {c.config.required_skills.length > 0 ? (
                      c.config.required_skills.join(', ')
                    ) : (
                      <span className="italic text-muted">None specified</span>
                    )}
                  </span>
                </div>
                {c.config.preferred_skills && c.config.preferred_skills.length > 0 && (
                  <div className="flex items-baseline gap-2">
                    <span className="text-muted font-semibold w-24 shrink-0">Preferred:</span>
                    <span className="text-zinc-300">{c.config.preferred_skills.join(', ')}</span>
                  </div>
                )}
                {c.config.hard_requirements && c.config.hard_requirements.length > 0 && (
                  <div className="flex items-baseline gap-2">
                    <span className="text-muted font-semibold w-24 shrink-0 text-red-400/90">Hard Req:</span>
                    <span className="text-red-400 font-medium">{c.config.hard_requirements.join(', ')}</span>
                  </div>
                )}
                
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border/20 pt-3 mt-3">
                  <div>
                    <span className="text-muted font-medium">Min Experience:</span>{' '}
                    <span className="font-mono text-ink font-bold">{c.config.min_years_experience} yrs</span>
                  </div>
                  <div>
                    <span className="text-muted font-medium">Pass Score:</span>{' '}
                    <span className="font-mono text-emerald-400 font-bold">≥ {c.config.advance_threshold}</span>
                  </div>
                  <div>
                    <span className="text-muted font-medium">Review Score:</span>{' '}
                    <span className="font-mono text-amber-400 font-bold">≥ {c.config.review_threshold}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {criteriaList?.length === 0 && (
            <div className="rounded-xl border border-dashed border-border bg-surface p-8 text-center text-muted">
              No criteria active. Incoming CVs will not be auto-screened until you define a criteria template.
            </div>
          )}
        </div>
      </section>

      {/* New criteria set form */}
      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-ink">
            {editingId ? 'Edit Criteria Set' : 'New Criteria Set'}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {editingId
              ? `Modifying parameters for: ${form.title}`
              : 'Configure target job requirements, thresholds, and scoring weights.'}
          </p>
        </div>

        <form
          key={editingId || `new-${resetKey}`}
          onSubmit={(e) => {
            e.preventDefault()
            submitMutation.mutate()
          }}
          className="space-y-5 rounded-xl border border-border bg-surface p-6 shadow-sm"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted">Job Title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-lg border border-border bg-paper px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
              placeholder="e.g. Senior Backend Engineer"
            />
          </div>

          <ListField
            label="Required skills"
            value={form.required_skills}
            onChange={(v) => setForm({ ...form, required_skills: v })}
            placeholder="Python, PostgreSQL, AWS"
          />
          <ListField
            label="Preferred skills"
            value={form.preferred_skills}
            onChange={(v) => setForm({ ...form, preferred_skills: v })}
            placeholder="Kubernetes, Terraform"
          />
          <ListField
            label="Hard requirements"
            value={form.hard_requirements}
            onChange={(v) => setForm({ ...form, hard_requirements: v })}
            placeholder="Authorized to work in the EU"
          />

          <div className="grid grid-cols-3 gap-3 border-t border-border/40 pt-4">
            <div>
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted">Min Experience</label>
              <input
                type="number"
                min={0}
                value={form.min_years_experience}
                onChange={(e) =>
                  setForm({ ...form, min_years_experience: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-border bg-paper px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted">Pass Threshold</label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.advance_threshold}
                onChange={(e) =>
                  setForm({ ...form, advance_threshold: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-border bg-paper px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-muted">Review Threshold</label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.review_threshold}
                onChange={(e) =>
                  setForm({ ...form, review_threshold: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-border bg-paper px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="border-t border-border/40 pt-4">
            <span className="block text-xs font-semibold uppercase tracking-wider text-muted mb-2">Scoring Weights (Sum to 1.0)</span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[10px] text-muted font-medium">Skills Weight</label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  value={form.weight_skills}
                  onChange={(e) => setForm({ ...form, weight_skills: Number(e.target.value) })}
                  className="w-full rounded-lg border border-border bg-paper px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted font-medium">Experience Weight</label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  value={form.weight_experience}
                  onChange={(e) => setForm({ ...form, weight_experience: Number(e.target.value) })}
                  className="w-full rounded-lg border border-border bg-paper px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted font-medium">Education Weight</label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  value={form.weight_education}
                  onChange={(e) => setForm({ ...form, weight_education: Number(e.target.value) })}
                  className="w-full rounded-lg border border-border bg-paper px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] text-muted font-medium">Other Weight</label>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  value={form.weight_other}
                  onChange={(e) => setForm({ ...form, weight_other: Number(e.target.value) })}
                  className="w-full rounded-lg border border-border bg-paper px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-paper p-3 text-xs text-muted flex items-center justify-between">
            <span>Weights Sum:</span>
            <span className={`font-mono font-bold ${Math.abs(weightsSum - 1.0) < 0.0001 ? 'text-emerald-400' : 'text-red-400'}`}>
              {weightsSum.toFixed(2)}
            </span>
          </div>

          <div className="flex gap-3">
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setForm(EMPTY)
                  setEditingId(null)
                }}
                className="flex-1 rounded-lg border border-zinc-850 bg-surface px-4 py-2.5 text-sm font-semibold text-muted hover:text-ink transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={submitMutation.isPending || Math.abs(weightsSum - 1.0) > 0.0001}
              className={`rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent/90 disabled:opacity-50 transition-colors shadow-md shadow-accent/10 ${
                editingId ? 'flex-[2]' : 'w-full'
              }`}
            >
              {submitMutation.isPending ? 'Saving...' : editingId ? 'Save Changes' : 'Create Criteria Set'}
            </button>
          </div>
          {submitMutation.isError && (
            <p className="text-xs text-red-400 text-center">Failed to save — check the API logs.</p>
          )}
        </form>
      </section>
    </div>
  )
}
