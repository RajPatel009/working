import { HashRouter, Link, Route, Routes } from 'react-router-dom'
import { Info, Shield, User } from 'lucide-react'
import { en } from './i18n/en'
import { DataStoreProvider } from './lib/dataStore'
import { useDataStore } from './lib/dataStoreContext'
import { AdminPage } from './pages/AdminPage'
import { AuthPage } from './pages/AuthPage'
import { PlacePage } from './pages/PlacePage'
import { ResultsPage } from './pages/ResultsPage'
import { SearchPage } from './pages/SearchPage'
import './styles/app.css'

function AppShell() {
  const { places, profile } = useDataStore()
  const hasSamplePlaces = places.some((p) => p.isSample)

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="brand-group">
            <span className="brand-name">{en.appName}</span>
            <span className="area-pill">{en.areaTag}</span>
          </Link>

          <nav style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {profile?.role === 'admin' && (
              <Link className="topbar-link" to="/admin">
                <Shield size={16} aria-hidden="true" />
                <span>{en.nav.admin}</span>
              </Link>
            )}
            <Link className="topbar-link" to="/auth">
              <User size={16} aria-hidden="true" />
              <span>{profile ? `${profile.points} pts` : en.nav.signIn}</span>
            </Link>
          </nav>
        </div>
      </header>

      {hasSamplePlaces && (
        <div className="sample-banner" role="note">
          <div className="container sample-banner-inner">
            <Info size={18} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <span>{en.sampleBanner}</span>
          </div>
        </div>
      )}

      <Routes>
        <Route path="/" element={<SearchPage />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/place/:id" element={<PlacePage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<SearchPage />} />
      </Routes>
    </div>
  )
}

export function App() {
  return (
    <HashRouter>
      <DataStoreProvider>
        <AppShell />
      </DataStoreProvider>
    </HashRouter>
  )
}

export default App
