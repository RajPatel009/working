import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
} from 'maplibre-gl'
import { LocateFixed, Navigation, Utensils, X } from 'lucide-react'
import { en } from '../i18n/en'
import { formatRupeeRange, formatRupees } from '../lib/cost'
import { buildGoogleMapsDirectionsUrl } from '../lib/directions'
import {
  MAP_CONFIG,
  getMapOptions,
  hasOlaMapsKey,
  isWebGLAvailable,
} from '../lib/mapProvider'
import type { BudgetStatus, Coordinates, PlaceEstimate, TravelMode } from '../types/domain'
import { StatusBadge } from './StatusBadge'

interface ResultsMapViewProps {
  estimates: PlaceEstimate[]
  origin: Coordinates
  travelMode: TravelMode
  searchQueryString: string
  onMapLoadFailed: (reason: string) => void
}

const STATUS_PREFIX: Record<BudgetStatus, string> = {
  fits: '✓',
  tight: '~',
  over: '✕',
}

const CLUSTER_RADIUS_PX = 54
const MAX_CLUSTER_ZOOM = 16.5

interface PinGroup {
  key: string
  lng: number
  lat: number
  items: PlaceEstimate[] // sorted cheapest totalLow first
}

function groupOverlappingPins(map: MapLibreMap, estimates: PlaceEstimate[]): PinGroup[] {
  const sorted = [...estimates].sort(
    (a, b) => a.breakdown.totalLow - b.breakdown.totalLow,
  )
  const projected = sorted.map((est) => ({
    est,
    pt: map.project([est.place.lng, est.place.lat]),
  }))

  const visited = new Set<number>()
  const groups: PinGroup[] = []
  const zoom = map.getZoom()

  for (let i = 0; i < projected.length; i += 1) {
    if (visited.has(i)) continue
    visited.add(i)
    const anchor = projected[i]
    const members: PlaceEstimate[] = [anchor.est]

    // At very high zoom, still merge pins sitting on top of each other (< 18px)
    const radius = zoom >= MAX_CLUSTER_ZOOM ? 18 : CLUSTER_RADIUS_PX

    for (let j = i + 1; j < projected.length; j += 1) {
      if (visited.has(j)) continue
      const dx = projected[j].pt.x - anchor.pt.x
      const dy = projected[j].pt.y - anchor.pt.y
      if (Math.hypot(dx, dy) <= radius) {
        visited.add(j)
        members.push(projected[j].est)
      }
    }

    // Keep cheapest first so overlapping groups always highlight the lowest price
    members.sort((a, b) => a.breakdown.totalLow - b.breakdown.totalLow)
    const cheapest = members[0]

    groups.push({
      key: members.map((m) => m.place.id).join('_'),
      lng: cheapest.place.lng,
      lat: cheapest.place.lat,
      items: members,
    })
  }

  return groups
}

function computeBounds(origin: Coordinates, estimates: PlaceEstimate[]): LngLatBounds {
  const bounds = new LngLatBounds([origin.lng, origin.lat], [origin.lng, origin.lat])
  for (const est of estimates) {
    bounds.extend([est.place.lng, est.place.lat])
  }
  return bounds
}

export function ResultsMapView({
  estimates,
  origin,
  travelMode,
  searchQueryString,
  onMapLoadFailed,
}: ResultsMapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const markersRef = useRef<Marker[]>([])
  const loadedRef = useRef(false)
  const onFailRef = useRef(onMapLoadFailed)
  useEffect(() => {
    onFailRef.current = onMapLoadFailed
  }, [onMapLoadFailed])

  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [locateMessage, setLocateMessage] = useState('')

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

    const groups = groupOverlappingPins(map, items)
    groups.forEach((group, groupOrder) => {
      const cheapest = group.items[0]
      const btn = document.createElement('button')
      btn.type = 'button'
      // Ensure cheaper pins always render above more expensive pins
      btn.style.zIndex = String(1000 - groupOrder)

      const lowPrice = formatRupees(cheapest.breakdown.totalLow)
      const isGrouped = group.items.length > 1

      if (isGrouped) {
        btn.className = `map-pin-pill map-pin-${cheapest.status}`
        btn.textContent = `${STATUS_PREFIX[cheapest.status]} ${lowPrice} (+${group.items.length - 1})`
        btn.setAttribute(
          'aria-label',
          `${group.items.length} places here, lowest ${lowPrice} at ${cheapest.place.name}. Tap to zoom or view.`,
        )
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation()
          if (map.getZoom() < MAX_CLUSTER_ZOOM) {
            const groupBounds = new LngLatBounds(
              [group.items[0].place.lng, group.items[0].place.lat],
              [group.items[0].place.lng, group.items[0].place.lat],
            )
            for (const item of group.items) {
              groupBounds.extend([item.place.lng, item.place.lat])
            }
            if (
              groupBounds.getNorthEast().lng !== groupBounds.getSouthWest().lng ||
              groupBounds.getNorthEast().lat !== groupBounds.getSouthWest().lat
            ) {
              map.fitBounds(groupBounds, { padding: 72, maxZoom: 16.8, duration: 300 })
              return
            }
            map.easeTo({
              center: [group.lng, group.lat],
              zoom: Math.min(17, map.getZoom() + 2),
            })
            return
          }
          setSelectedGroupIds(group.items.map((m) => m.place.id))
          setSelectedIndex(0)
        })
      } else {
        const rangeLabel =
          cheapest.breakdown.totalHigh > cheapest.breakdown.totalLow
            ? `${lowPrice}–${formatRupees(cheapest.breakdown.totalHigh)}`
            : lowPrice
        btn.className = `map-pin-pill map-pin-${cheapest.status}`
        btn.textContent = `${STATUS_PREFIX[cheapest.status]} ${rangeLabel}`
        btn.setAttribute('aria-label', `${cheapest.place.name}: ${btn.textContent}`)
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation()
          setSelectedGroupIds([cheapest.place.id])
          setSelectedIndex(0)
        })
      }

      const marker = new Marker({ element: btn })
        .setLngLat([group.lng, group.lat])
        .addTo(map)
      markersRef.current.push(marker)
    })
  }

  useEffect(() => {
    if (!isWebGLAvailable()) {
      onFailRef.current(en.results.mapLoadError)
      return
    }
    const container = containerRef.current
    if (!container) return

    const initialCenter: [number, number] =
      Number.isFinite(origin.lng) && Number.isFinite(origin.lat)
        ? [origin.lng, origin.lat]
        : MAP_CONFIG.defaultCenter

    const map = new MapLibreMap(getMapOptions(container, initialCenter, MAP_CONFIG.defaultZoom))
    mapRef.current = map
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right')

    const originEl = document.createElement('div')
    originEl.className = 'map-origin-dot'
    originEl.title = origin.label
    originEl.setAttribute('aria-label', `Start: ${origin.label}`)
    const originMarker = new Marker({ element: originEl })
      .setLngLat([origin.lng, origin.lat])
      .addTo(map)

    const fitAll = () => {
      const items = estimatesRef.current
      if (items.length > 0) {
        map.fitBounds(computeBounds(origin, items), {
          padding: 56,
          maxZoom: 15,
          duration: 0,
        })
      }
    }

    const sync = () => renderMarkers(map, estimatesRef.current)

    fitAll()
    sync()

    map.on('load', () => {
      loadedRef.current = true
      fitAll()
      sync()
    })
    map.on('zoomend', sync)
    map.on('moveend', sync)

    map.on('error', (event) => {
      const errName = (event as { error?: { name?: string } })?.error?.name
      if (errName === 'AbortError') return
      if (!loadedRef.current) {
        onFailRef.current(en.results.mapLoadError)
      }
    })

    return () => {
      for (const marker of markersRef.current) {
        marker.remove()
      }
      markersRef.current = []
      originMarker.remove()
      map.remove()
      mapRef.current = null
      loadedRef.current = false
    }
  }, [origin])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (latestEstimates.length > 0) {
      map.fitBounds(computeBounds(origin, latestEstimates), {
        padding: 56,
        maxZoom: 15,
        duration: 0,
      })
    }
    renderMarkers(map, latestEstimates)
  }, [latestEstimates, origin])

  const handleMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocateMessage('GPS unavailable — centered on start point.')
      mapRef.current?.easeTo({ center: [origin.lng, origin.lat], zoom: 14 })
      return
    }
    setLocateMessage('Finding your location...')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocateMessage('')
        mapRef.current?.easeTo({
          center: [pos.coords.longitude, pos.coords.latitude],
          zoom: 14.5,
        })
      },
      () => {
        setLocateMessage('Location blocked — centered on your start point.')
        mapRef.current?.easeTo({ center: [origin.lng, origin.lat], zoom: 14 })
      },
      { enableHighAccuracy: false, timeout: 6000 },
    )
  }

  const activeId = selectedGroupIds[selectedIndex] ?? null
  const selected = estimates.find((est) => est.place.id === activeId) ?? null

  return (
    <div className="stack-sm">
      <p className="helper-note">{en.results.mapLegendNote}</p>
      <div className="map-shell">
        <div ref={containerRef} className="map-canvas" />

        <button
          type="button"
          className="map-locate-btn"
          onClick={handleMyLocation}
          aria-label={en.results.myLocation}
          title={en.results.myLocation}
        >
          <LocateFixed size={18} aria-hidden="true" />
        </button>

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
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <StatusBadge status={selected.status} />
                <button
                  type="button"
                  className="map-popup-close"
                  aria-label="Close place preview"
                  onClick={() => setSelectedGroupIds([])}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {selectedGroupIds.length > 1 && (
              <div className="summary-bar" style={{ marginBottom: 8 }}>
                <span className="helper-note">
                  Place {selectedIndex + 1} of {selectedGroupIds.length} here
                </span>
                <button
                  type="button"
                  className="chip-btn"
                  style={{ minHeight: 34, fontSize: '0.8rem', padding: '4px 10px' }}
                  onClick={() =>
                    setSelectedIndex((idx) => (idx + 1) % selectedGroupIds.length)
                  }
                >
                  Next here
                </button>
              </div>
            )}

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
                href={buildGoogleMapsDirectionsUrl(
                  origin,
                  selected.place.lat,
                  selected.place.lng,
                  travelMode,
                )}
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

      {locateMessage && <p className="helper-note">{locateMessage}</p>}
      {!hasOlaMapsKey() && <p className="helper-note">{en.results.mapFallbackNote}</p>}
    </div>
  )
}
