import { setWorkerUrl, type MapOptions, type StyleSpecification } from 'maplibre-gl'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

setWorkerUrl(maplibreWorkerUrl)

const OLA_MAPS_API_KEY = (import.meta.env.VITE_OLA_MAPS_API_KEY as string | undefined)?.trim() ?? ''
const OLA_STYLE_URL =
  'https://api.olamaps.io/tiles/vector/v1/styles/default-light-standard-ml/style.json'

/**
 * Free OpenStreetMap raster style used only when VITE_OLA_MAPS_API_KEY is unset.
 * Keeping the map provider isolated in this single file makes swapping providers trivial.
 */
const OSM_FALLBACK_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm-tiles',
      type: 'raster',
      source: 'osm',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
}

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
  center: [number, number],
  zoom = 13.5,
): MapOptions {
  if (hasOlaMapsKey()) {
    return {
      container,
      style: OLA_STYLE_URL,
      center,
      zoom,
      attributionControl: false,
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
    style: OSM_FALLBACK_STYLE,
    center,
    zoom,
    attributionControl: false,
  }
}
