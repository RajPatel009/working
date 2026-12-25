import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Map as MapLibreMap, Marker, NavigationControl } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { Navigation, Utensils } from 'lucide-react'
import { en } from '../i18n/en'
import { formatRupeeRange, formatRupees } from '../lib/cost'
import { getMapOptions, hasOlaMapsKey, isWebGLAvailable } from '../lib/mapProvider'
import type { BudgetStatus, Coordinates, PlaceEstimate, TravelMode } from '../types/domain'
import { StatusBadge } from './StatusBadge'

interface ResultsMapViewProps {
  estimates: PlaceEstimate[]
  origin: Coordinates
  travelMode: TravelMode
  searchQueryString: string
}

const STATUS_PREFIX: Record<BudgetStatus, string> = {
  fits: '✓',
  tight: '~',
  over: '✕',
}

const CLUSTER_RADIUS_PX = 52
const MAX_CLUSTER_ZOOM = 14.5

function buildDirectionsUrl(lat: number, lng: number, mode: TravelMode): string {
  const gmapsMode = mode === 'walk' ? 'walking' : 'driving'
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=${gmapsMode}`
}

interface PinCluster {
  key: string
  lng: number
  lat: number
  items: PlaceEstimate[]
}

function clusterEstimatesOnScreen(
  map: MapLibreMap,
  estimates: PlaceEstimate[],
): PinCluster[] {
  const zoom = map.getZoom()
  if (zoom >= MAX_CLUSTER_ZOOM) {
    return estimates.map((est) => ({
      key: `p-${est.place.id}`,
      lng: est.place.lng,
      lat: est.place.lat,
      items: [est],
    }))
  }

  const projected = estimates.map((est) => ({
    est,
    pt: map.project([est.place.lng, est.place.lat]),
  }))

  const visited = new Set<number>()
  const clusters: PinCluster[] = []

  for (let i = 0; i < projected.length; i += 1) {
    if (visited.has(i)) continue
    visited.add(i)
    const anchor = projected[i]
    const group: PlaceEstimate[] = [anchor.est]

    for (let j = i + 1; j < projected.length; j += 1) {
      if (visited.has(j)) continue
      const dx = projected[j].pt.x - anchor.pt.x
      const dy = projected[j].pt.y - anchor.pt.y
      if (Math.hypot(dx, dy) <= CLUSTER_RADIUS_PX) {
        visited.add(j)
        group.push(projected[j].est)
      }
    }

    if (group.length === 1) {
      clusters.push({
        key: `p-${group[0].place.id}`,
        lng: group[0].place.lng,
        lat: group[0].place.lat,
        items: group,
      })
    } else {
      const avgLat = group.reduce((sum, item) => sum + item.place.lat, 0) / group.length
      const avgLng = group.reduce((sum, item) => sum + item.place.lng, 0) / group.length
      clusters.push({
        key: `c-${group.map((g) => g.place.id).join('_')}`,
        lng: avgLng,
        lat: avgLat,
        items: group,
      })
    }
  }

  return clusters
}

export function ResultsMapView({
  estimates,
  origin,
  travelMode,
  searchQueryString,
}: ResultsMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const markersRef = useRef<Marker[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [webglError] = useState(() => !isWebGLAvailable())
  const [tileWarning, setTileWarning] = useState(false)

  const latestEstimates = useMemo(() => estimates, [estimates])
  const estimatesRef = useRef(latestEstimates)
  useEffect(() => {
    estimatesRef.current = latestEstimates
  }, [latestEstimates])

  const renderMarkers = (map: MapLibreMap, items: PlaceEstimate[]) => {
    for (const marker of markersRef.current) {
      marker.remove()
    }
    markersRef.current = []

    const clusters = clusterEstimatesOnScreen(map, items)
    for (const cluster of clusters) {
      const btn = document.createElement('button')
      btn.type = 'button'

      if (cluster.items.length > 1) {
        btn.className = 'map-cluster-pill'
        btn.textContent = `${cluster.items.length} places`
        btn.setAttribute('aria-label', `${btn.textContent}, tap to zoom in`)
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation()
          map.easeTo({
            center: [cluster.lng, cluster.lat],
            zoom: Math.min(16, map.getZoom() + 2),
          })
        })
      } else {
        const est = cluster.items[0]
        const totalLabel = `${STATUS_PREFIX[est.status]} ${formatRupees(est.breakdown.totalLow)}${
          est.breakdown.totalHigh > est.breakdown.totalLow
            ? `–${formatRupees(est.breakdown.totalHigh)}`
            : ''
        }`
        btn.className = `map-pin-pill map-pin-${est.status}`
        btn.textContent = totalLabel
        btn.setAttribute('aria-label', `${est.place.name}: ${totalLabel}`)
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation()
          setSelectedId(est.place.id)
        })
      }

      const marker = new Marker({ element: btn })
        .setLngLat([cluster.lng, cluster.lat])
        .addTo(map)
      markersRef.current.push(marker)
    }
  }

  useEffect(() => {
    if (webglError) return
    const container = containerRef.current
    if (!container) return

    const map = new MapLibreMap(getMapOptions(container, [origin.lng, origin.lat], 13))
    mapRef.current = map
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right')

    const originEl = document.createElement('div')
    originEl.className = 'map-origin-dot'
    originEl.title = origin.label
    const originMarker = new Marker({ element: originEl })
      .setLngLat([origin.lng, origin.lat])
      .addTo(map)

    const sync = () => renderMarkers(map, estimatesRef.current)

    // Render markers immediately so pins appear even before tiles finish downloading
    sync()
    map.on('load', sync)
    map.on('zoomend', sync)
    map.on('moveend', sync)

    map.on('error', (event) => {
      const errName = (event as { error?: { name?: string } })?.error?.name
      if (errName === 'AbortError') return
      setTileWarning(true)
    })

    return () => {
      for (const marker of markersRef.current) {
        marker.remove()
      }
      markersRef.current = []
      originMarker.remove()
      map.remove()
      mapRef.current = null
    }
  }, [origin.lat, origin.lng, origin.label, webglError])

  // Re-cluster immediately when filters change
  useEffect(() => {
    if (!mapRef.current) return
    renderMarkers(mapRef.current, latestEstimates)
  }, [latestEstimates])

  const selected = estimates.find((est) => est.place.id === selectedId) ?? null

  if (webglError) {
    return (
      <div className="state-box">
        <p className="error-text">{en.results.mapLoadError}</p>
      </div>
    )
  }

  return (
    <div className="stack-sm">
      <p className="helper-note">{en.results.mapLegendNote}</p>
      {tileWarning && (
        <p className="helper-note" style={{ color: '#854D0E', fontWeight: 700 }}>
          Some map tiles were slow to load — pins and prices still work below.
        </p>
      )}
      <div className="map-shell">
        <div ref={containerRef} className="map-canvas" />

        {selected && (
          <div className="map-popup-card">
            <div className="place-card-top" style={{ marginBottom: 8 }}>
              <div>
                <h3 className="place-title" style={{ fontSize: '1.05rem' }}>
                  {selected.place.name}
                </h3>
                <div className="place-meta">
                  <span>{en.placeTypes[selected.place.placeType]}</span>
                  <span>•</span>
                  <span>{selected.place.area}</span>
                </div>
              </div>
              <StatusBadge status={selected.status} />
            </div>

            <div className="cost-hero" style={{ marginBottom: 8, padding: '8px 10px' }}>
              <span className="cost-hero-label">{en.results.totalCostLabel}</span>
              <span className="cost-hero-amount" style={{ fontSize: '1.35rem' }}>
                {formatRupeeRange(selected.breakdown.totalLow, selected.breakdown.totalHigh)}
              </span>
            </div>

            <div className="card-actions">
              <Link
                className="link-btn"
                to={`/place/${selected.place.id}?${searchQueryString}`}
              >
                <Utensils size={16} aria-hidden="true" />
                {en.results.viewMenuButton}
              </Link>
              <a
                className="link-btn-secondary"
                href={buildDirectionsUrl(selected.place.lat, selected.place.lng, travelMode)}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Navigation size={16} aria-hidden="true" />
                {en.results.directionsButton}
              </a>
            </div>
          </div>
        )}
      </div>

      {!hasOlaMapsKey() && <p className="helper-note">{en.results.mapFallbackNote}</p>}
    </div>
  )
}
