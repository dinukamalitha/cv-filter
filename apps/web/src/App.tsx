import { NavLink, Route, Routes } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from './lib/api'
import CandidateListPage from './pages/CandidateListPage'
import CandidateDetailPage from './pages/CandidateDetailPage'
import CriteriaPage from './pages/CriteriaPage'

function NavItem({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 border ${
          isActive
            ? 'bg-accent/15 text-accent border-accent/30 shadow-[0_0_12px_rgba(99,102,241,0.15)]'
            : 'border-transparent text-muted hover:text-ink hover:bg-white/5'
        }`
      }
    >
      {label}
    </NavLink>
  )
}

export default function App() {
  const { data: scanStatus } = useQuery({
    queryKey: ['scanning'],
    queryFn: () => api.getScanning(),
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
    initialData: { scanning: false },
    staleTime: 0,
  })

  const isScreeningLive = scanStatus.scanning === true

  return (
    <div className="min-h-screen bg-paper text-ink selection:bg-accent/30">
      <header className="sticky top-0 z-50 border-b border-border/60 bg-surface/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            {/* SVG Logo: Funnel/Filter Icon */}
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-500/20">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="h-5 w-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 0 1-.659 1.591l-5.432 5.432a2.25 2.25 0 0 0-.659 1.591v2.927a2.25 2.25 0 0 1-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 0 0-.659-1.591L3.659 7.409A2.25 2.25 0 0 1 3 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0 1 12 3Z" />
              </svg>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
              <h1 className="text-md font-bold tracking-tight bg-gradient-to-r from-white via-zinc-200 to-indigo-300 bg-clip-text text-transparent">
                Agentic CV Filter
              </h1>
              {isScreeningLive && (
                <div className="flex items-center gap-1.5 rounded-full border border-advance/20 bg-advance/5 px-2 py-0.5 text-[10px] font-medium text-advance">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-advance opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-advance"></span>
                  </span>
                  <span>Screening Live</span>
                </div>
              )}
            </div>
          </div>
          <nav className="flex gap-1.5">
            <NavItem to="/" label="Candidates" />
            <NavItem to="/criteria" label="Criteria" />
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <Routes>
          <Route path="/" element={<CandidateListPage />} />
          <Route path="/candidates/:id" element={<CandidateDetailPage />} />
          <Route path="/criteria" element={<CriteriaPage />} />
        </Routes>
      </main>
    </div>
  )
}
