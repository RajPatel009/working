import { useEffect, useRef, useState } from 'react'
import { Map as MapLibreMap, Marker, NavigationControl, type MapMouseEvent } from 'maplibre-gl'
import { LocateFixed, MapPin, X } from 'lucide-react'
import { en } from '../i18n/en'
import {
  MAP_CONFIG,
  getMapOptions,
  hasOlaMapsKey,
  isWebGLAvailable,
} from '../lib/mapProvider'
import type { Coordinates } from '../types/domain'

interface OriginMapPickerModalProps {
  initialOrigin: Coordinates
  onSelectOrigin: (coords: Coordinates) => void
  onClose: () => void
}

function makePickedCoordinates(lat: number, lng: number, labelPrefix = 'Map pin'): Coordinates {
  const fixedLat = Number(lat.toFixed(5))
  const fixedLng = Number(lng.toFixed(5))
  return {
    lat: fixedLat,
    lng: fixedLng,
    label: `${labelPrefix} (${fixedLat.toFixed(3)}, ${fixedLng.toFixed(3)})`,
    source: 'map_pick',
  }
}

export function OriginMapPickerModal({
  initialOrigin,
  onSelectOrigin,
  onClose,
}: OriginMapPickerModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const markerRef = useRef<Marker | null>(null)
  const loadedRef = useRef(false)
  const selectOriginRef = useRef(onSelectOrigin)
  useEffect(() => {
    selectOriginRef.current = onSelectOrigin
  }, [onSelectOrigin])

  const [picked, setPicked] = useState<{ lat: number; lng: number }>({
    lat: initialOrigin.lat,
    lng: initialOrigin.lng,
  })
  const [mapFailed, setMapFailed] = useState(() => !isWebGLAvailable())
  const [gpsStatus, setGpsStatus] = useState('')

  useEffect(() => {
    if (mapFailed) return
    const container = containerRef.current
    if (!container) return

    const startCenter: [number, number] =
      Number.isFinite(initialOrigin.lng) && Number.isFinite(initialOrigin.lat)
        ? [initialOrigin.lng, initialOrigin.lat]
        : MAP_CONFIG.defaultCenter

    const map = new MapLibreMap(getMapOptions(container, startCenter, 14))
    mapRef.current = map
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right')

    const marker = new Marker({ color: '#0D5C55', draggable: true })
      .setLngLat(startCenter)
      .addTo(map)
    markerRef.current = marker

    const updatePoint = (lat: number, lng: number) => {
      const next = makePickedCoordinates(lat, lng)
      setPicked({ lat: next.lat, lng: next.lng })
      selectOriginRef.current(next)
    }

    marker.on('dragend', () => {
      const pos = marker.getLngLat()
      updatePoint(pos.lat, pos.lng)
    })

    map.on('click', (event: MapMouseEvent) => {
      const { lat, lng } = event.lngLat
      marker.setLngLat([lng, lat])
      updatePoint(lat, lng)
    })

    map.on('load', () => {
      loadedRef.current = true
    })

    map.on('error', () => {
      if (!loadedRef.current) {
        setMapFailed(true)
      }
    })

    return () => {
      marker.remove()
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
  }, [initialOrigin.lat, initialOrigin.lng, mapFailed])

  const handleMyLocation = () => {
    if (!('geolocation' in navigator)) {
      setGpsStatus('GPS is unavailable on this browser.')
      return
    }
    setGpsStatus('Locating...')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5))
        const lng = Number(pos.coords.longitude.toFixed(5))
        setGpsStatus('')
        setPicked({ lat, lng })
        markerRef.current?.setLngLat([lng, lat])
        mapRef.current?.easeTo({ center: [lng, lat], zoom: 15 })
        selectOriginRef.current({
          lat,
          lng,
          label: 'Your current location',
          source: 'gps',
        })
      },
      () => {
        setGpsStatus('Location access blocked. Tap anywhere on the map instead.')
      },
      { enableHighAccuracy: false, timeout: 7000 },
    )
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={en.mapPicker.title}>
      <div className="modal-sheet">
        <div className="summary-bar" style={{ marginBottom: 0 }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{en.mapPicker.title}</h2>
          <button
            type="button"
            className="stepper-btn"
            aria-label={en.mapPicker.cancel}
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <p className="helper-note">{en.mapPicker.hint}</p>

        {mapFailed ? (
          <p className="error-text">
            Map could not load right now. Use a quick Ponda spot or GPS on the search screen.
          </p>
        ) : (
          <div className="map-shell" style={{ height: '48dvh', minHeight: 280 }}>
            <div ref={containerRef} className="map-canvas" />
            <button
              type="button"
              className="map-locate-btn"
              onClick={handleMyLocation}
              aria-label={en.mapPicker.myLocation}
              title={en.mapPicker.myLocation}
            >
              <LocateFixed size={18} aria-hidden="true" />
            </button>
          </div>
        )}

        {gpsStatus && <p className="helper-note">{gpsStatus}</p>}
        {!hasOlaMapsKey() && <p className="helper-note">{en.results.mapFallbackNote}</p>}

        <div className="helper-note" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <MapPin size={16} aria-hidden="true" />
          <span>
            {picked.lat.toFixed(4)}, {picked.lng.toFixed(4)}
          </span>
        </div>

        <button
          type="button"
          className="primary-btn"
          style={{ minHeight: 48, fontSize: '1rem' }}
          onClick={onClose}
        >
          {en.mapPicker.confirm}
        </button>
      </div>
    </div>
  )
}
