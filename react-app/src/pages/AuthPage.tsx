import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Award, LogOut, Shield, UserCheck } from 'lucide-react'
import { en } from '../i18n/en'
import { useDataStore } from '../lib/dataStoreContext'

export function AuthPage() {
  const {
    isLiveBackend,
    profile,
    signInWithPassword,
    signUpWithPassword,
    signInWithMagicLink,
    signInDemo,
    signOut,
  } = useDataStore()

  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const nextPath = searchParams.get('next') || '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleAction = async (fn: () => Promise<void>, okText?: string) => {
    setError(null)
    setMessage(null)
    setBusy(true)
    try {
      await fn()
      if (okText) {
        setMessage(okText)
      } else {
        navigate(nextPath)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page-pad container page-narrow stack-md">
      <div className="card stack-md">
        <div>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>{en.auth.title}</h1>
          <p className="helper-note">{en.auth.subtitle}</p>
        </div>

        {profile ? (
          <div className="stack-sm">
            <div className="mini-stat" style={{ padding: 14 }}>
              <div className="mini-stat-label">{en.auth.signedInAs}</div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>
                {profile.displayName} ({profile.email})
              </div>
              <div className="place-meta" style={{ marginTop: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Award size={16} color="#0D5C55" aria-hidden="true" />
                  {en.auth.pointsLabel}: <strong>{profile.points}</strong>
                </span>
                <span>•</span>
                <span>
                  {en.auth.roleLabel}: <strong>{profile.role}</strong>
                </span>
              </div>
            </div>

            {profile.role === 'admin' && (
              <Link className="link-btn" to="/admin">
                <Shield size={18} aria-hidden="true" />
                <span>{en.auth.openAdminBtn}</span>
              </Link>
            )}

            <button
              type="button"
              className="secondary-btn"
              onClick={() => void signOut()}
            >
              <LogOut size={18} aria-hidden="true" />
              <span>{en.auth.signOutBtn}</span>
            </button>
          </div>
        ) : !isLiveBackend ? (
          <div className="stack-sm">
            <div className="mini-stat" style={{ padding: 14, background: 'var(--sample-bg)', borderColor: 'var(--sample-border)' }}>
              <strong>{en.auth.demoModeTitle}</strong>
              <p className="helper-note" style={{ marginTop: 4, color: 'var(--sample-ink)' }}>
                {en.auth.demoModeBody}
              </p>
            </div>

            <button
              type="button"
              className="primary-btn"
              onClick={() => {
                signInDemo('user')
                navigate(nextPath)
              }}
            >
              <UserCheck size={20} aria-hidden="true" />
              <span>{en.auth.demoUserBtn}</span>
            </button>

            <button
              type="button"
              className="secondary-btn"
              onClick={() => {
                signInDemo('admin')
                navigate('/admin')
              }}
            >
              <Shield size={20} aria-hidden="true" />
              <span>{en.auth.demoAdminBtn}</span>
            </button>
          </div>
        ) : (
          <form
            className="stack-sm"
            onSubmit={(e) => {
              e.preventDefault()
              void handleAction(() => signInWithPassword(email, password))
            }}
          >
            <label className="field-label" htmlFor="auth-email">
              {en.auth.emailLabel}
            </label>
            <input
              id="auth-email"
              type="email"
              required
              className="text-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <label className="field-label" htmlFor="auth-password">
              {en.auth.passwordLabel}
            </label>
            <input
              id="auth-password"
              type="password"
              className="text-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {error && <p className="error-text">{error}</p>}
            {message && <p className="status-badge status-fits">{message}</p>}

            <button type="submit" className="primary-btn" disabled={busy}>
              {en.auth.signInBtn}
            </button>

            <div className="loc-actions">
              <button
                type="button"
                className="secondary-btn"
                disabled={busy}
                onClick={() =>
                  void handleAction(
                    () => signUpWithPassword(email, password),
                    'Account created! Check email if confirmation is enabled.',
                  )
                }
              >
                {en.auth.signUpBtn}
              </button>
              <button
                type="button"
                className="secondary-btn"
                disabled={busy}
                onClick={() =>
                  void handleAction(() => signInWithMagicLink(email), en.auth.magicSent)
                }
              >
                {en.auth.magicLinkBtn}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  )
}
