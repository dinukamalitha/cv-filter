import { Decision } from '../lib/api'

const STYLES: Record<Decision, string> = {
  advance: 'bg-accentSoft text-advance border-advance/30',
  review: 'bg-[#FBF1E3] text-review border-review/30',
  rejected: 'bg-[#F6E9E9] text-rejected border-rejected/30',
}

const LABELS: Record<Decision, string> = {
  advance: 'Advance',
  review: 'Needs review',
  rejected: 'Rejected',
}

export default function DecisionBadge({ decision }: { decision: Decision | null }) {
  if (!decision) {
    return (
      <span className="inline-flex items-center rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted">
        Pending
      </span>
    )
  }
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${STYLES[decision]}`}
    >
      {LABELS[decision]}
    </span>
  )
}
