import { setWorkerUrl, type MapOptions } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'

// Vite worker setup per OpenFreeMap quick start (https://openfreemap.org/quick_start/)
setWorkerUrl(workerUrl)

const OLA_MAPS_API_KEY = (import.meta.env.VITE_OLA_MAPS_API_KEY as string | undefined)?.trim() ?? ''

/**
 * Single map provider configuration file.
 * Switch to Ola Maps later by setting VITE_OLA_MAPS_API_KEY or updating provider/styleUrl below.
 * Note: MapLibre uses [longitude, latitude] order.
 */
export const MAP_CONFIG = {
  provider: (OLA_MAPS_API_KEY ? 'ola_maps' : 'openfreemap') as 'openfreemap' | 'ola_maps',
  openFreeMapStyleUrl: 'https://tiles.openfreemap.org/styles/liberty',
  olaMapsStyleUrl:
    'https://api.olamaps.io/tiles/vector/v1/styles/default-light-standard-ml/style.json',
  // Ponda, Goa: [longitude, latitude]
  defaultCenter: [74.0152, 15.4034] as [number, number],
  defaultZoom: 13.5,
  requiredCredits:
    '<a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
} as const

export function hasOlaMapsKey(): boolean {
  return OLA_MAPS_API_KEY.length > 0
}

export function isWebGLAvailable(): boolean {
  if (typeof document === 'undefined') return true
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl')),
    )
  } catch {
    return false
  }
}

export function getMapOptions(
  container: HTMLElement,
  center: [number, number] = MAP_CONFIG.defaultCenter,
  zoom: number = MAP_CONFIG.defaultZoom,
): MapOptions {
  if (hasOlaMapsKey()) {
    return {
      container,
      style: MAP_CONFIG.olaMapsStyleUrl,
      center,
      zoom,
      attributionControl: { compact: false },
      transformRequest: (url) => {
        try {
          const parsed = new URL(url)
          if (parsed.hostname.endsWith('olamaps.io')) {
            parsed.searchParams.set('api_key', OLA_MAPS_API_KEY)
            return { url: parsed.toString() }
          }
        } catch {
          // Leave non-URL requests untouched
        }
        return { url }
      },
    }
  }

  return {
    container,
    style: MAP_CONFIG.openFreeMapStyleUrl,
    center,
    zoom,
    attributionControl: { compact: false },
  }
}
