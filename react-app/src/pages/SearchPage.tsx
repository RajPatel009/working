import { Suspense, lazy, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Bike, Car, Footprints, LocateFixed, MapPin, Minus, Plus, Search } from 'lucide-react'
import { PONDA_LANDMARKS } from '../data/samplePlaces'
import { en } from '../i18n/en'
import { parseSearchParams, serializeSearchParams } from '../lib/searchParams'
import type { Coordinates, DietFilter, TravelMode } from '../types/domain'

const OriginMapPickerModal = lazy(() =>
  import('../components/OriginMapPickerModal').then((m) => ({
    default: m.OriginMapPickerModal,
  })),
)

export function SearchPage() {
  const [urlParams] = useSearchParams()
  const initial = parseSearchParams(urlParams.toString())
  const navigate = useNavigate()

  const [budgetText, setBudgetText] = useState(String(initial.budget))
  const [people, setPeople] = useState(initial.people)
  const [diet, setDiet] = useState<DietFilter>(initial.diet)
  const [travelMode, setTravelMode] = useState<TravelMode>(initial.travelMode)
  const [includeDrinks, setIncludeDrinks] = useState(initial.includeDrinks)
  const [origin, setOrigin] = useState<Coordinates>(initial.origin)

  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsDenied, setGpsDenied] = useState(false)
  const [showMapPicker, setShowMapPicker] = useState(false)
  const [budgetError, setBudgetError] = useState('')

  const handleUseLocation = () => {
    if (!('geolocation' in navigator)) {
      setGpsDenied(true)
      return
    }
    setGpsLoading(true)
    setGpsDenied(false)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsLoading(false)
        setOrigin({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          label: 'Your current location',
          source: 'gps',
        })
      },
      () => {
        setGpsLoading(false)
        setGpsDenied(true)
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    )
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const parsedBudget = Number(budgetText)
    if (!Number.isFinite(parsedBudget) || parsedBudget < 50) {
      setBudgetError(en.search.invalidBudget)
      return
    }
    setBudgetError('')
    const qs = serializeSearchParams({
      budget: Math.round(parsedBudget),
      people,
      diet,
      travelMode,
      includeDrinks,
      origin,
    })
    navigate(`/results?${qs}`)
  }

  return (
    <main className="page-pad container search-shell">
      <p className="pitch-banner">{en.pitch}</p>

      <form className="card stack-md" onSubmit={handleSubmit} noValidate>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '1.35rem' }}>{en.search.heading}</h1>
          <p className="helper-note">{en.search.subheading}</p>
        </div>

        <div className="search-grid-2">
          {/* Budget input */}
          <div>
            <label className="field-label" htmlFor="budget-input">
              {en.search.budgetLabel}
            </label>
            <div className="budget-input-wrap">
              <span className="rupee-prefix" aria-hidden="true">
                ₹
              </span>
              <input
                id="budget-input"
                className="budget-input"
                type="number"
                inputMode="numeric"
                min={50}
                step={50}
                placeholder={en.search.budgetPlaceholder}
                value={budgetText}
                onChange={(e) => {
                  setBudgetText(e.target.value)
                  if (budgetError) setBudgetError('')
                }}
              />
            </div>
            <div className="preset-row">
              {en.search.budgetPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`chip-btn ${Number(budgetText) === preset ? 'active' : ''}`}
                  onClick={() => {
                    setBudgetText(String(preset))
                    setBudgetError('')
                  }}
                >
                  ₹{preset}
                </button>
              ))}
            </div>
            {budgetError && (
              <p className="error-text" style={{ marginTop: 8 }}>
                {budgetError}
              </p>
            )}
          </div>

          {/* People stepper */}
          <div>
            <span className="field-label">{en.search.peopleLabel}</span>
            <div className="stepper-row">
              <button
                type="button"
                className="stepper-btn"
                aria-label="Decrease people"
                disabled={people <= 1}
                onClick={() => setPeople((p) => Math.max(1, p - 1))}
              >
                <Minus size={20} />
              </button>
              <span className="stepper-value">
                {people} {people === 1 ? en.search.personSingular : en.search.personPlural}
              </span>
              <button
                type="button"
                className="stepper-btn"
                aria-label="Increase people"
                disabled={people >= 20}
                onClick={() => setPeople((p) => Math.min(20, p + 1))}
              >
                <Plus size={20} />
              </button>
            </div>
          </div>
        </div>

        <div className="search-grid-2">
          {/* Diet */}
          <div>
            <span className="field-label">{en.search.dietLabel}</span>
            <div className="seg-grid">
              {(
                [
                  { value: 'any', label: en.search.dietAny },
                  { value: 'veg', label: en.search.dietVeg },
                  { value: 'non_veg', label: en.search.dietNonVeg },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`seg-btn ${diet === opt.value ? 'active' : ''}`}
                  onClick={() => setDiet(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Travel mode */}
          <div>
            <span className="field-label">{en.search.travelLabel}</span>
            <div className="seg-grid">
              <button
                type="button"
                className={`seg-btn ${travelMode === 'walk' ? 'active' : ''}`}
                onClick={() => setTravelMode('walk')}
              >
                <Footprints size={20} aria-hidden="true" />
                <span>{en.search.travelWalk}</span>
              </button>
              <button
                type="button"
                className={`seg-btn ${travelMode === 'two_wheeler' ? 'active' : ''}`}
                onClick={() => setTravelMode('two_wheeler')}
              >
                <Bike size={20} aria-hidden="true" />
                <span>{en.search.travelTwoWheeler}</span>
              </button>
              <button
                type="button"
                className={`seg-btn ${travelMode === 'taxi' ? 'active' : ''}`}
                onClick={() => setTravelMode('taxi')}
              >
                <Car size={20} aria-hidden="true" />
                <span>{en.search.travelTaxi}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Optional drinks toggle */}
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={includeDrinks}
            onChange={(e) => setIncludeDrinks(e.target.checked)}
          />
          <span>{en.search.includeDrinksLabel}</span>
        </label>

        {/* Starting point */}
        <div className="stack-sm">
          <span className="field-label" style={{ marginBottom: 0 }}>
            {en.search.locationLabel}: <span style={{ color: 'var(--accent)' }}>{origin.label}</span>
          </span>

          <div className="loc-actions">
            <button
              type="button"
              className="secondary-btn"
              onClick={handleUseLocation}
              disabled={gpsLoading}
            >
              <LocateFixed size={18} aria-hidden="true" />
              <span>{gpsLoading ? en.search.locating : en.search.useGpsButton}</span>
            </button>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setShowMapPicker(true)}
            >
              <MapPin size={18} aria-hidden="true" />
              <span>{en.search.pickOnMapButton}</span>
            </button>
          </div>

          {origin.source === 'gps' && <p className="helper-note">{en.search.gpsActiveNote}</p>}
          {gpsDenied && <p className="error-text">{en.search.gpsDeniedNote}</p>}

          <div className="stack-sm" style={{ gap: 6 }}>
            <span className="helper-note" style={{ fontWeight: 700 }}>
              {en.search.quickLandmarksLabel}
            </span>
            <div className="filter-scroll">
              {PONDA_LANDMARKS.map((spot) => (
                <button
                  key={spot.label}
                  type="button"
                  className={`chip-btn ${origin.label === spot.label ? 'active' : ''}`}
                  onClick={() => {
                    setOrigin(spot)
                    setGpsDenied(false)
                  }}
                >
                  {spot.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button type="submit" className="primary-btn">
          <Search size={22} aria-hidden="true" />
          <span>{en.search.submitButton}</span>
        </button>
      </form>

      {showMapPicker && (
        <Suspense
          fallback={
            <div className="modal-backdrop">
              <div className="modal-sheet">
                <p style={{ margin: 0, fontWeight: 700 }}>{en.mapPicker.loadingMap}</p>
              </div>
            </div>
          }
        >
          <OriginMapPickerModal
            initialOrigin={origin}
            onConfirm={(coords) => {
              setOrigin(coords)
              setGpsDenied(false)
              setShowMapPicker(false)
            }}
            onClose={() => setShowMapPicker(false)}
          />
        </Suspense>
      )}
    </main>
  )
}
