import { describe, expect, it } from 'vitest'
import { buildGoogleMapsDirectionsUrl } from './directions'

describe('buildGoogleMapsDirectionsUrl', () => {
  const origin = { lat: 15.4148, lng: 73.9877 }

  it('includes origin, destination, and two-wheeler travelmode for two_wheeler', () => {
    const url = buildGoogleMapsDirectionsUrl(origin, 15.4076, 74.0102, 'two_wheeler')
    const parsed = new URL(url)
    expect(parsed.origin + parsed.pathname).toBe('https://www.google.com/maps/dir/')
    expect(parsed.searchParams.get('api')).toBe('1')
    expect(parsed.searchParams.get('origin')).toBe('15.4148,73.9877')
    expect(parsed.searchParams.get('destination')).toBe('15.4076,74.0102')
    expect(parsed.searchParams.get('travelmode')).toBe('two-wheeler')
  })

  it('uses walking for walk and driving for taxi', () => {
    const walkUrl = new URL(buildGoogleMapsDirectionsUrl(origin, 15.4021, 74.0148, 'walk'))
    expect(walkUrl.searchParams.get('travelmode')).toBe('walking')
    expect(walkUrl.searchParams.get('origin')).toBe('15.4148,73.9877')

    const taxiUrl = new URL(buildGoogleMapsDirectionsUrl(origin, 15.4021, 74.0148, 'taxi'))
    expect(taxiUrl.searchParams.get('travelmode')).toBe('driving')
    expect(taxiUrl.searchParams.get('origin')).toBe('15.4148,73.9877')
  })
})
