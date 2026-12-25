import { useEffect, useRef, useState } from 'react'
import { Map as MapLibreMap, Marker, NavigationControl, type MapMouseEvent } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { MapPin, X } from 'lucide-react'
import { en } from '../i18n/en'
import { getMapOptions, hasOlaMapsKey, isWebGLAvailable } from '../lib/mapProvider'
import type { Coordinates } from '../types/domain'

interface OriginMapPickerModalProps {
  initialOrigin: Coordinates
  onConfirm: (coords: Coordinates) => void
  onClose: () => void
}

export function OriginMapPickerModal({
  initialOrigin,
  onConfirm,
  onClose,
}: OriginMapPickerModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
  const markerRef = useRef<Marker | null>(null)
  const [picked, setPicked] = useState<{ lat: number; lng: number }>({
    lat: initialOrigin.lat,
    lng: initialOrigin.lng,
  })
  const [webglError] = useState(() => !isWebGLAvailable())
  const [tileWarning, setTileWarning] = useState(false)

  useEffect(() => {
    if (webglError) return
    const container = containerRef.current
    if (!container) return

    const map = new MapLibreMap(
      getMapOptions(container, [initialOrigin.lng, initialOrigin.lat], 14),
    )
    mapRef.current = map
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right')

    const marker = new Marker({ color: '#0D5C55', draggable: true })
      .setLngLat([initialOrigin.lng, initialOrigin.lat])
      .addTo(map)
    markerRef.current = marker

    marker.on('dragend', () => {
      const pos = marker.getLngLat()
      setPicked({ lat: Number(pos.lat.toFixed(5)), lng: Number(pos.lng.toFixed(5)) })
    })

    map.on('click', (event: MapMouseEvent) => {
      const { lat, lng } = event.lngLat
      marker.setLngLat([lng, lat])
      setPicked({ lat: Number(lat.toFixed(5)), lng: Number(lng.toFixed(5)) })
    })

    map.on('error', () => {
      setTileWarning(true)
    })

    return () => {
      marker.remove()
      map.remove()
    }
  }, [initialOrigin.lat, initialOrigin.lng, webglError])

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

        {webglError ? (
          <p className="error-text">{en.results.mapLoadError}</p>
        ) : (
          <div className="map-shell" style={{ height: '48dvh', minHeight: 280 }}>
            <div ref={containerRef} className="map-canvas" />
          </div>
        )}

        {tileWarning && !webglError && (
          <p className="helper-note" style={{ color: '#854D0E', fontWeight: 700 }}>
            Map background tiles are slow — you can still drag or tap the pin.
          </p>
        )}

        {!hasOlaMapsKey() && <p className="helper-note">{en.results.mapFallbackNote}</p>}

        <div className="helper-note" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <MapPin size={16} aria-hidden="true" />
          <span>
            {picked.lat.toFixed(4)}, {picked.lng.toFixed(4)}
          </span>
        </div>

        <div className="loc-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>
            {en.mapPicker.cancel}
          </button>
          <button
            type="button"
            className="primary-btn"
            style={{ minHeight: 48, fontSize: '1rem' }}
            onClick={() =>
              onConfirm({
                lat: picked.lat,
                lng: picked.lng,
                label: `Map pin (${picked.lat.toFixed(3)}, ${picked.lng.toFixed(3)})`,
                source: 'map_pick',
              })
            }
          >
            {en.mapPicker.confirm}
          </button>
        </div>
      </div>
    </div>
  )
}
