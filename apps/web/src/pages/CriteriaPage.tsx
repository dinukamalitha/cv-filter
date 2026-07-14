import { useState } from 'react'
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
  return (
    <div>
      <label className="mb-1 block text-sm font-medium">{label}</label>
      <input
        type="text"
        placeholder={placeholder}
        defaultValue={value.join(', ')}
        onBlur={(e) =>
          onChange(
            e.target.value
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          )
        }
        className="w-full rounded-md border border-border px-3 py-1.5 text-sm"
      />
      <p className="mt-1 text-xs text-muted">Comma-separated</p>
    </div>
  )
}

export default function CriteriaPage() {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<JobCriteriaConfig>(EMPTY)

  const { data: criteriaList } = useQuery({
    queryKey: ['criteria'],
    queryFn: () => api.listCriteria(),
  })

  const createMutation = useMutation({
    mutationFn: () => api.createCriteria(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['criteria'] })
      setForm(EMPTY)
    },
  })

  const weightsSum =
    form.weight_skills + form.weight_experience + form.weight_education + form.weight_other

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <section>
        <h2 className="mb-4 text-lg font-semibold">Active criteria sets</h2>
        <div className="space-y-3">
          {criteriaList?.map((c) => (
            <div key={c.id} className="rounded-lg border border-border bg-surface p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">{c.config.title}</h3>
                <button
                  onClick={() => api.deactivateCriteria(c.id).then(() =>
                    queryClient.invalidateQueries({ queryKey: ['criteria'] }),
                  )}
                  className="text-xs text-muted hover:text-rejected"
                >
                  Deactivate
                </button>
              </div>
              <p className="mt-1 text-xs text-muted">
                Required: {c.config.required_skills.join(', ') || '—'}
              </p>
              <p className="text-xs text-muted">
                Min. experience: {c.config.min_years_experience} yrs · Advance ≥{' '}
                {c.config.advance_threshold}
              </p>
            </div>
          ))}
          {criteriaList?.length === 0 && (
            <p className="text-sm text-muted">
              No criteria yet — incoming CVs won't be evaluated until you add one.
            </p>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">New criteria set</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createMutation.mutate()
          }}
          className="space-y-4 rounded-lg border border-border bg-surface p-5"
        >
          <div>
            <label className="mb-1 block text-sm font-medium">Job title</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-md border border-border px-3 py-1.5 text-sm"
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

          <div>
            <label className="mb-1 block text-sm font-medium">Minimum years experience</label>
            <input
              type="number"
              min={0}
              value={form.min_years_experience}
              onChange={(e) =>
                setForm({ ...form, min_years_experience: Number(e.target.value) })
              }
              className="w-32 rounded-md border border-border px-3 py-1.5 text-sm"
            />
          </div>

          <div className="rounded-md border border-border p-3 text-xs text-muted">
            Scoring weights must sum to 1.0 — currently{' '}
            <span className={weightsSum === 1 ? 'text-accent' : 'text-rejected'}>
              {weightsSum.toFixed(2)}
            </span>
          </div>

          <button
            type="submit"
            disabled={createMutation.isPending || weightsSum !== 1}
            className="w-full rounded-md bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90 disabled:opacity-50"
          >
            Create criteria set
          </button>
          {createMutation.isError && (
            <p className="text-sm text-rejected">Failed to save — check the API logs.</p>
          )}
        </form>
      </section>
    </div>
  )
}
