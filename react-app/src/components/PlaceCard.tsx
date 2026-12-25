import { Link } from 'react-router-dom'
import { Clock, MapPin, Navigation, Utensils } from 'lucide-react'
import { en } from '../i18n/en'
import { formatRupeeRange } from '../lib/cost'
import type { PlaceEstimate, TravelMode } from '../types/domain'
import { StatusBadge } from './StatusBadge'

interface PlaceCardProps {
  estimate: PlaceEstimate
  travelMode: TravelMode
  searchQueryString: string
}

function buildDirectionsUrl(lat: number, lng: number, mode: TravelMode): string {
  const gmapsMode = mode === 'walk' ? 'walking' : 'driving'
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=${gmapsMode}`
}

export function PlaceCard({ estimate, travelMode, searchQueryString }: PlaceCardProps) {
  const { place, breakdown, status, isOpenNow } = estimate

  return (
    <article className="place-card">
      <div className="place-card-top">
        <div>
          <h2 className="place-title">{place.name}</h2>
          <div className="place-meta">
            {place.isSample && <span className="sample-tag">{en.sampleBadge}</span>}
            <span>{en.placeTypes[place.placeType]}</span>
            <span>•</span>
            <span>{place.area}</span>
          </div>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="cost-hero">
        <span className="cost-hero-label">{en.results.totalCostLabel}</span>
        <span className="cost-hero-amount">
          {formatRupeeRange(breakdown.totalLow, breakdown.totalHigh)}
        </span>
      </div>

      <div className="cost-breakdown-line">
        <div className="mini-stat">
          <span className="mini-stat-label">{en.results.foodLabel}</span>
          <span className="mini-stat-value">
            {formatRupeeRange(breakdown.foodLow, breakdown.foodHigh)}
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-stat-label">{en.results.taxLabel}</span>
          <span className="mini-stat-value">
            {place.pricesIncludeTax
              ? en.results.taxIncluded
              : formatRupeeRange(breakdown.taxLow, breakdown.taxHigh)}
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-stat-label">{en.results.travelLabel}</span>
          <span className="mini-stat-value">
            {travelMode === 'walk'
              ? en.results.walkFree
              : formatRupeeRange(breakdown.travelLow, breakdown.travelHigh)}
          </span>
        </div>
      </div>

      <div className="place-meta">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <MapPin size={15} aria-hidden="true" />
          {en.results.roundTripNote(breakdown.distanceKmEstimate.toFixed(1))}
        </span>
        <span>•</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <Clock size={15} aria-hidden="true" />
          {isOpenNow ? en.results.openLabel : en.results.closedLabel}
        </span>
      </div>

      <div className="card-actions">
        <Link className="link-btn" to={`/place/${place.id}?${searchQueryString}`}>
          <Utensils size={18} aria-hidden="true" />
          {en.results.viewMenuButton}
        </Link>
        <a
          className="link-btn-secondary"
          href={buildDirectionsUrl(place.lat, place.lng, travelMode)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Navigation size={18} aria-hidden="true" />
          {en.results.directionsButton}
        </a>
      </div>
    </article>
  )
}
