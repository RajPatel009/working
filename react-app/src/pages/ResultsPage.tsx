import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertCircle, List, Map as MapIcon, SlidersHorizontal } from 'lucide-react'
import { PlaceCard } from '../components/PlaceCard'
import { en } from '../i18n/en'
import { estimatePlaceOuting, formatRupees } from '../lib/cost'
import { useDataStore } from '../lib/dataStoreContext'
import { parseSearchParams, serializeSearchParams } from '../lib/searchParams'
import type { PlaceType } from '../types/domain'

const ResultsMapView = lazy(() =>
  import('../components/ResultsMapView').then((m) => ({
    default: m.ResultsMapView,
  })),
)

const PLACE_TYPES: PlaceType[] = [
  'restaurant',
  'cafe',
  'bar',
  'hotel_restaurant',
  'dhaba',
  'food_stall',
]

export function ResultsPage() {
  const [urlParams, setUrlParams] = useSearchParams()
  const search = useMemo(() => parseSearchParams(urlParams.toString()), [urlParams])
  const { places, travelRates, loading: isLoading, error: dataError, refreshData } = useDataStore()

  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')
  const [mapErrorMsg, setMapErrorMsg] = useState<string | null>(null)
  const [selectedType, setSelectedType] = useState<PlaceType | 'all'>('all')
  const [vegOnlyFilter, setVegOnlyFilter] = useState(search.diet === 'veg')
  const [openNowFilter, setOpenNowFilter] = useState(false)

  const loadError = Boolean(dataError)
  const searchQueryString = useMemo(() => serializeSearchParams(search), [search])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [searchQueryString])

  const allEstimates = useMemo(() => {
    return places
      .map((place) => estimatePlaceOuting(place, search, travelRates))
      .filter((est) => est.matchesDiet)
      .sort((a, b) => a.breakdown.totalLow - b.breakdown.totalLow)
  }, [places, search, travelRates])

  const filteredEstimates = useMemo(() => {
    return allEstimates.filter((est) => {
      if (selectedType !== 'all' && est.place.placeType !== selectedType) return false
      if (vegOnlyFilter && !est.place.isVegOnly && !est.place.items.some((i) => i.isVeg && i.dishRole === 'main')) {
        return false
      }
      if (openNowFilter && !est.isOpenNow) return false
      return true
    })
  }, [allEstimates, selectedType, vegOnlyFilter, openNowFilter])

  const anyAffordable = filteredEstimates.some((est) => est.status !== 'over')
  const cheapestOption = filteredEstimates[0] ?? allEstimates[0] ?? null

  const toggleDrinks = () => {
    const next = { ...search, includeDrinks: !search.includeDrinks }
    setUrlParams(serializeSearchParams(next))
  }

  const resetFilters = () => {
    setSelectedType('all')
    setVegOnlyFilter(false)
    setOpenNowFilter(false)
  }

  return (
    <div>
      <section className="results-header">
        <div className="container">
          <div className="summary-bar">
            <div>
              <div className="summary-main">
                {formatRupees(search.budget)} • {search.people}{' '}
                {search.people === 1 ? en.search.personSingular : en.search.personPlural} •{' '}
                {search.travelMode === 'walk'
                  ? en.search.travelWalk
                  : search.travelMode === 'two_wheeler'
                    ? en.search.travelTwoWheeler
                    : en.search.travelTaxi}
              </div>
              <div className="summary-sub">From: {search.origin.label}</div>
            </div>

            <Link className="link-btn-secondary" to={`/?${searchQueryString}`}>
              <SlidersHorizontal size={16} aria-hidden="true" />
              <span>{en.results.editSearch}</span>
            </Link>
          </div>

          <div className="results-controls-row">
            <div className="view-tabs" role="tablist" aria-label="Results view">
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'list'}
                className={`chip-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
              >
                <List size={18} aria-hidden="true" />
                <span>{en.results.listTab}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'map'}
                className={`chip-btn ${viewMode === 'map' ? 'active' : ''}`}
                onClick={() => {
                  setMapErrorMsg(null)
                  setViewMode('map')
                }}
              >
                <MapIcon size={18} aria-hidden="true" />
                <span>{en.results.mapTab}</span>
              </button>
            </div>

            <div className="filter-scroll" aria-label="Filters">
              <button
                type="button"
                className={`chip-btn ${vegOnlyFilter ? 'active' : ''}`}
                onClick={() => setVegOnlyFilter((v) => !v)}
              >
                {en.results.vegFilter}
              </button>
              <button
                type="button"
                className={`chip-btn ${openNowFilter ? 'active' : ''}`}
                onClick={() => setOpenNowFilter((v) => !v)}
              >
                {en.results.openNowFilter}
              </button>
              <button
                type="button"
                className={`chip-btn ${search.includeDrinks ? 'active' : ''}`}
                onClick={toggleDrinks}
              >
                {en.results.drinksFilter}
              </button>
              <button
                type="button"
                className={`chip-btn ${selectedType === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedType('all')}
              >
                {en.results.allTypes}
              </button>
              {PLACE_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`chip-btn ${selectedType === type ? 'active' : ''}`}
                  onClick={() => setSelectedType(type)}
                >
                  {en.placeTypes[type]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <main className="page-pad container stack-md">
        {mapErrorMsg && (
          <div className="error-text" role="status">
            {mapErrorMsg}
          </div>
        )}

        {isLoading ? (
          <div className="state-box" role="status">
            <strong>{en.results.loadingTitle}</strong>
            <p className="helper-note">{en.results.loadingBody}</p>
          </div>
        ) : loadError ? (
          <div className="state-box" role="alert">
            <AlertCircle size={28} color="#DC2626" aria-hidden="true" />
            <strong>{en.results.errorTitle}</strong>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => void refreshData()}
            >
              {en.results.errorRetry}
            </button>
          </div>
        ) : filteredEstimates.length === 0 ? (
          <div className="state-box">
            <strong>{en.results.emptyFilterTitle}</strong>
            <p className="helper-note">{en.results.emptyFilterBody}</p>
            <button type="button" className="secondary-btn" onClick={resetFilters}>
              {en.results.resetFilters}
            </button>
          </div>
        ) : (
          <>
            <p className="helper-note" style={{ fontWeight: 700, margin: 0 }}>
              {en.results.showingCount(filteredEstimates.length, allEstimates.length)}
            </p>

            {!anyAffordable && cheapestOption && (
              <div className="state-box" style={{ borderColor: '#B45309', background: '#FEF9C3' }}>
                <strong>{en.results.nothingFitsTitle}</strong>
                <p className="helper-note" style={{ color: '#78350F' }}>
                  {en.results.nothingFitsBody}
                </p>
                <div style={{ fontWeight: 800, color: '#78350F' }}>
                  {en.results.nearestCheaperHeading}: {cheapestOption.place.name} (
                  {en.results.shortByLabel(
                    Math.max(1, cheapestOption.breakdown.totalLow - search.budget),
                  )}
                  )
                </div>
                {search.travelMode === 'taxi' && (
                  <p className="helper-note" style={{ color: '#78350F', fontWeight: 700 }}>
                    {en.results.walkTip}
                  </p>
                )}
              </div>
            )}

            {viewMode === 'map' ? (
              <Suspense
                fallback={
                  <div className="state-box">
                    <strong>{en.mapPicker.loadingMap}</strong>
                  </div>
                }
              >
                <ResultsMapView
                  estimates={filteredEstimates}
                  origin={search.origin}
                  travelMode={search.travelMode}
                  searchQueryString={searchQueryString}
                  onMapLoadFailed={(reason) => {
                    setMapErrorMsg(reason)
                    setViewMode('list')
                  }}
                />
              </Suspense>
            ) : (
              <div className="results-grid">
                {filteredEstimates.map((estimate) => (
                  <PlaceCard
                    key={estimate.place.id}
                    estimate={estimate}
                    origin={search.origin}
                    travelMode={search.travelMode}
                    searchQueryString={searchQueryString}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
