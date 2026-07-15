import { Decision } from '../lib/api'

const STYLES: Record<Decision, string> = {
  advance: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.05)]',
  review: 'bg-amber-500/10 text-amber-400 border-amber-500/20 shadow-[0_0_12px_rgba(245,158,11,0.05)]',
  rejected: 'bg-red-500/10 text-red-400 border-red-500/20 shadow-[0_0_12px_rgba(239,68,68,0.05)]',
}

const LABELS: Record<Decision, string> = {
  advance: '⚡ Advance',
  review: '🔍 Needs review',
  rejected: '❌ Rejected',
}

export default function DecisionBadge({ decision }: { decision: Decision | null }) {
  if (!decision) {
    return (
      <span className="inline-flex items-center rounded-full border border-zinc-700/50 bg-zinc-500/10 px-2.5 py-0.5 text-xs font-semibold text-zinc-400">
        ⏳ Pending
      </span>
    )
  }
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide transition-all ${STYLES[decision]}`}
    >
      {LABELS[decision]}
    </span>
  )
}
