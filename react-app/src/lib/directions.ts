import type { Coordinates, TravelMode } from '../types/domain'

/**
 * Builds a Google Maps Directions URL per https://developers.google.com/maps/documentation/urls/get-started
 * Includes the chosen starting point (origin), destination, and travelmode
 * ('walking', 'two-wheeler', or 'driving').
 */
export function buildGoogleMapsDirectionsUrl(
  origin: Pick<Coordinates, 'lat' | 'lng'>,
  destinationLat: number,
  destinationLng: number,
  travelMode: TravelMode,
): string {
  const gmapsTravelMode =
    travelMode === 'walk'
      ? 'walking'
      : travelMode === 'two_wheeler'
        ? 'two-wheeler'
        : 'driving'

  const params = new URLSearchParams({
    api: '1',
    origin: `${origin.lat},${origin.lng}`,
    destination: `${destinationLat},${destinationLng}`,
    travelmode: gmapsTravelMode,
  })

  return `https://www.google.com/maps/dir/?${params.toString()}`
}
