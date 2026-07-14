import { NavLink, Route, Routes } from 'react-router-dom'
import CandidateListPage from './pages/CandidateListPage'
import CandidateDetailPage from './pages/CandidateDetailPage'
import CriteriaPage from './pages/CriteriaPage'

function NavItem({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
          isActive ? 'bg-ink text-white' : 'text-muted hover:text-ink hover:bg-surface'
        }`
      }
    >
      {label}
    </NavLink>
  )
}

export default function App() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-sm text-muted">cv-filter /</span>
            <h1 className="text-lg font-semibold tracking-tight">Screening queue</h1>
          </div>
          <nav className="flex gap-1">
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
