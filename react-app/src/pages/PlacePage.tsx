import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Check,
  Edit3,
  Navigation,
  ShieldCheck,
} from 'lucide-react'
import { StatusBadge } from '../components/StatusBadge'
import { en } from '../i18n/en'
import {
  buildSuggestedMeals,
  daysSinceChecked,
  estimatePlaceOuting,
  formatRupeeRange,
  formatRupees,
} from '../lib/cost'
import { useDataStore } from '../lib/dataStoreContext'
import { buildGoogleMapsDirectionsUrl } from '../lib/directions'
import { stripExifAndResize } from '../lib/imageClean'
import { parseSearchParams, serializeSearchParams } from '../lib/searchParams'
import type { MenuItem } from '../types/domain'

export function PlacePage() {
  const { id } = useParams<{ id: string }>()
  const [urlParams] = useSearchParams()
  const search = useMemo(() => parseSearchParams(urlParams.toString()), [urlParams])
  const searchQueryString = useMemo(() => serializeSearchParams(search), [search])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  const {
    places,
    travelRates,
    profile,
    submitPriceConfirm,
    submitPriceChange,
    submitMenuPhoto,
  } = useDataStore()

  const place = places.find((p) => p.id === id)

  const [activeEditItem, setActiveEditItem] = useState<MenuItem | null>(null)
  const [proposedPrice, setProposedPrice] = useState('')
  const [reportNote, setReportNote] = useState('')
  const [photoNote, setPhotoNote] = useState('')
  const [showPhotoUpload, setShowPhotoUpload] = useState(false)
  const [actionBusy, setActionBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  if (!place) {
    return (
      <main className="page-pad container page-narrow">
        <div className="state-box">
          <strong>{en.placePage.notFound}</strong>
          <Link className="link-btn-secondary" to={`/results?${searchQueryString}`}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{en.placePage.backToResults}</span>
          </Link>
        </div>
      </main>
    )
  }

  const estimate = estimatePlaceOuting(place, search, travelRates)
  const suggestedMeals = buildSuggestedMeals(place, search, travelRates)
  const directionsUrl = buildGoogleMapsDirectionsUrl(
    search.origin,
    place.lat,
    place.lng,
    search.travelMode,
  )
  const sortedSections = [...place.sections].sort((a, b) => a.sortOrder - b.sortOrder)

  const handleConfirmPrice = async (item: MenuItem) => {
    setFeedback(null)
    setActionBusy(true)
    try {
      await submitPriceConfirm(place.id, item)
      setFeedback({ type: 'ok', text: en.placePage.confirmSuccess })
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not send confirmation.',
      })
    } finally {
      setActionBusy(false)
    }
  }

  const handleSubmitPriceChange = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!activeEditItem) return
    const num = Number(proposedPrice)
    if (!Number.isFinite(num) || num < 0) {
      setFeedback({ type: 'err', text: 'Enter a valid price in ₹.' })
      return
    }
    setFeedback(null)
    setActionBusy(true)
    try {
      await submitPriceChange(place.id, activeEditItem, Math.round(num), reportNote)
      setActiveEditItem(null)
      setProposedPrice('')
      setReportNote('')
      setFeedback({ type: 'ok', text: en.placePage.submissionSent })
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to submit report.',
      })
    } finally {
      setActionBusy(false)
    }
  }

  const handlePhotoSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setFeedback(null)
    setActionBusy(true)
    try {
      const cleaned = await stripExifAndResize(file)
      await submitMenuPhoto(place.id, cleaned.blob, cleaned.dataUrl, photoNote)
      setShowPhotoUpload(false)
      setPhotoNote('')
      setFeedback({ type: 'ok', text: en.placePage.submissionSent })
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not upload photo.',
      })
    } finally {
      setActionBusy(false)
      event.target.value = ''
    }
  }

  return (
    <main className="page-pad container page-narrow stack-md">
      <Link className="link-btn-secondary" to={`/results?${searchQueryString}`}>
        <ArrowLeft size={18} aria-hidden="true" />
        <span>{en.placePage.backToResults}</span>
      </Link>

      {/* Place header + Cost breakdown */}
      <section className="place-card">
        <div className="place-card-top">
          <div>
            <h1 className="place-title" style={{ fontSize: '1.35rem' }}>
              {place.name}
            </h1>
            <div className="place-meta">
              {place.isSample && <span className="sample-tag">{en.sampleBadge}</span>}
              <span>{en.placeTypes[place.placeType]}</span>
              <span>•</span>
              <span>{place.area}</span>
            </div>
            <p className="helper-note" style={{ marginTop: 4 }}>
              {place.address}
            </p>
          </div>
          <StatusBadge status={estimate.status} />
        </div>

        <div className="cost-hero">
          <span className="cost-hero-label">{en.results.totalCostLabel}</span>
          <span className="cost-hero-amount">
            {formatRupeeRange(estimate.breakdown.totalLow, estimate.breakdown.totalHigh)}
          </span>
        </div>

        <h2 style={{ margin: '4px 0 0', fontSize: '1rem' }}>{en.placePage.breakdownHeading}</h2>
        <div className="cost-breakdown-line">
          <div className="mini-stat">
            <span className="mini-stat-label">{en.results.foodLabel}</span>
            <span className="mini-stat-value">
              {formatRupeeRange(estimate.breakdown.foodLow, estimate.breakdown.foodHigh)}
            </span>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-label">{en.results.taxLabel}</span>
            <span className="mini-stat-value">
              {place.pricesIncludeTax
                ? en.results.taxIncluded
                : formatRupeeRange(estimate.breakdown.taxLow, estimate.breakdown.taxHigh)}
            </span>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-label">{en.results.travelLabel}</span>
            <span className="mini-stat-value">
              {search.travelMode === 'walk'
                ? en.results.walkFree
                : formatRupeeRange(estimate.breakdown.travelLow, estimate.breakdown.travelHigh)}
            </span>
          </div>
        </div>

        <div className="helper-note">
          {place.pricesIncludeTax
            ? en.placePage.taxRuleIncluded
            : en.placePage.taxRuleExtra(place.gstRate, place.alcoholTaxRate)}{' '}
          • {en.placePage.noServiceChargeNote}
        </div>

        <div className="mini-stat" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
            <ShieldCheck size={18} color="#0D5C55" aria-hidden="true" />
            {en.placePage.fssaiLabel}
          </span>
          <span style={{ fontWeight: 800 }}>
            {place.fssaiRating ? place.fssaiRating : en.placePage.fssaiUnavailable}
          </span>
        </div>

        <a
          className="link-btn"
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Navigation size={18} aria-hidden="true" />
          <span>{en.results.directionsButton}</span>
        </a>
      </section>

      {/* Suggested meals */}
      <section className="card stack-sm">
        <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{en.placePage.suggestedHeading}</h2>
        {suggestedMeals.length === 1 && !suggestedMeals[0].fitsBudget && (
          <p className="helper-note">{en.placePage.suggestedEmpty}</p>
        )}
        {suggestedMeals.map((meal) => (
          <div key={meal.id} className="mini-stat" style={{ padding: 12 }}>
            <div className="summary-bar" style={{ marginBottom: 6 }}>
              <strong>{meal.label}</strong>
              <strong style={{ fontSize: '1.1rem', color: meal.fitsBudget ? '#065F46' : '#991B1B' }}>
                {formatRupeeRange(meal.totalLow, meal.totalHigh)}
              </strong>
            </div>
            <ul style={{ margin: '0 0 6px', paddingLeft: 18 }}>
              {meal.items.map((entry) => (
                <li key={entry.item.id}>
                  {entry.quantity} × {entry.item.name} ({formatRupees(entry.item.currentPrice)})
                </li>
              ))}
            </ul>
            <div className="helper-note">
              Food {formatRupees(meal.foodCost)} + Tax{' '}
              {place.pricesIncludeTax ? 'incl.' : formatRupees(meal.taxCost)} + Travel{' '}
              {formatRupeeRange(meal.travelLow, meal.travelHigh)}
            </div>
          </div>
        ))}
      </section>

      {/* Feedback banner */}
      {feedback && (
        <div
          className={feedback.type === 'err' ? 'error-text' : 'status-badge status-fits'}
          style={{ borderRadius: 10, padding: '12px 14px', whiteSpace: 'normal' }}
          role="status"
        >
          {feedback.text}
        </div>
      )}

      {/* Contributor bar / Menu photo upload */}
      <section className="card stack-sm">
        <div className="summary-bar" style={{ marginBottom: 0, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{en.placePage.menuHeading}</h2>
          {profile ? (
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setShowPhotoUpload((v) => !v)}
            >
              <Camera size={17} aria-hidden="true" />
              <span>{en.placePage.uploadMenuPhotoBtn}</span>
            </button>
          ) : (
            <Link className="link-btn-secondary" to={`/auth?next=/place/${place.id}`}>
              {en.placePage.goToSignIn}
            </Link>
          )}
        </div>

        {!profile && <p className="helper-note">{en.placePage.signInPrompt}</p>}

        {showPhotoUpload && profile && (
          <div className="mini-stat stack-sm" style={{ padding: 12 }}>
            <p className="helper-note">{en.placePage.photoHint}</p>
            <input
              type="text"
              className="text-input"
              placeholder={en.placePage.noteLabel}
              value={photoNote}
              onChange={(e) => setPhotoNote(e.target.value)}
            />
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={actionBusy}
              onChange={handlePhotoSelect}
            />
            {actionBusy && <p className="helper-note">{en.placePage.photoUploading}</p>}
          </div>
        )}

        {/* Inline price report modal/box */}
        {activeEditItem && (
          <form className="mini-stat stack-sm" style={{ padding: 12, borderColor: '#0D5C55' }} onSubmit={handleSubmitPriceChange}>
            <strong>Update price for: {activeEditItem.name}</strong>
            <label className="field-label" style={{ marginBottom: 0 }} htmlFor="proposed-price">
              {en.placePage.proposedPriceLabel}
            </label>
            <input
              id="proposed-price"
              type="number"
              className="text-input"
              min={0}
              required
              value={proposedPrice}
              onChange={(e) => setProposedPrice(e.target.value)}
            />
            <input
              type="text"
              className="text-input"
              placeholder={en.placePage.noteLabel}
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value)}
            />
            <div className="loc-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setActiveEditItem(null)}
              >
                {en.placePage.cancel}
              </button>
              <button type="submit" className="primary-btn" style={{ minHeight: 48, fontSize: '1rem' }} disabled={actionBusy}>
                {en.placePage.submitReport}
              </button>
            </div>
          </form>
        )}

        {/* Full sectioned menu */}
        {sortedSections.map((section) => {
          const sectionItems = place.items.filter((i) => i.sectionId === section.id && i.isAvailable)
          if (sectionItems.length === 0) return null
          return (
            <div key={section.id} className="stack-sm" style={{ marginTop: 8 }}>
              <h3 style={{ margin: '4px 0', fontSize: '1rem', color: 'var(--accent)' }}>
                {section.name}
              </h3>

              {sectionItems.map((item) => {
                const ageDays = daysSinceChecked(item.lastCheckedAt)
                const isStale = ageDays > 30
                return (
                  <div
                    key={item.id}
                    className={`menu-item-row ${isStale ? 'menu-item-stale' : ''}`}
                  >
                    <div className="summary-bar" style={{ marginBottom: 4 }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '1rem' }}>{item.name}</div>
                        <div className="place-meta">
                          <span
                            className={`diet-pill ${item.isVeg ? 'diet-veg' : 'diet-nonveg'}`}
                          >
                            {item.isVeg ? en.placePage.vegLabel : en.placePage.nonVegLabel}
                          </span>
                          {item.isAlcohol && (
                            <span className="sample-tag">{en.placePage.alcoholLabel}</span>
                          )}
                          <span>{en.placePage.servesLabel(item.serves)}</span>
                        </div>
                      </div>

                      <div style={{ fontWeight: 900, fontSize: '1.2rem', fontVariantNumeric: 'tabular-nums' }}>
                        {formatRupees(item.currentPrice)}
                      </div>
                    </div>

                    <div className="place-meta" style={{ marginTop: 4 }}>
                      <span>
                        {ageDays === 0
                          ? en.placePage.checkedToday(item.checkCount)
                          : en.placePage.checkedDaysAgo(ageDays, item.checkCount)}
                      </span>
                      {isStale && (
                        <span className="stale-tag">
                          <AlertTriangle size={14} aria-hidden="true" />
                          {en.placePage.stalePriceTag}
                        </span>
                      )}
                    </div>

                    {profile && (
                      <div className="item-action-row">
                        <button
                          type="button"
                          className="chip-btn"
                          style={{ minHeight: 38, fontSize: '0.85rem' }}
                          disabled={actionBusy}
                          onClick={() => void handleConfirmPrice(item)}
                        >
                          <Check size={15} aria-hidden="true" />
                          {en.placePage.confirmPriceBtn}
                        </button>
                        <button
                          type="button"
                          className="chip-btn"
                          style={{ minHeight: 38, fontSize: '0.85rem' }}
                          onClick={() => {
                            setActiveEditItem(item)
                            setProposedPrice(String(item.currentPrice))
                            setReportNote('')
                          }}
                        >
                          <Edit3 size={15} aria-hidden="true" />
                          {en.placePage.reportChangeBtn}
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )
        })}
      </section>
    </main>
  )
}
