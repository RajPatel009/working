import { PONDA_CENTER } from '../data/samplePlaces'
import type { DietFilter, SearchParams, TravelMode } from '../types/domain'

export function serializeSearchParams(params: SearchParams): string {
  const sp = new URLSearchParams()
  sp.set('budget', String(params.budget))
  sp.set('people', String(params.people))
  sp.set('diet', params.diet)
  sp.set('travel', params.travelMode)
  sp.set('drinks', params.includeDrinks ? '1' : '0')
  sp.set('lat', params.origin.lat.toFixed(5))
  sp.set('lng', params.origin.lng.toFixed(5))
  sp.set('loc', params.origin.label)
  sp.set('src', params.origin.source)
  return sp.toString()
}

export function parseSearchParams(searchString: string): SearchParams {
  const sp = new URLSearchParams(searchString)
  const rawBudget = Number(sp.get('budget'))
  const rawPeople = Number(sp.get('people'))
  const rawDiet = sp.get('diet')
  const rawTravel = sp.get('travel')
  const rawLat = Number(sp.get('lat'))
  const rawLng = Number(sp.get('lng'))
  const rawSource = sp.get('src')

  const budget = Number.isFinite(rawBudget) && rawBudget >= 50 ? Math.round(rawBudget) : 800
  const people = Number.isFinite(rawPeople) && rawPeople >= 1 ? Math.min(20, Math.round(rawPeople)) : 2

  const diet: DietFilter =
    rawDiet === 'veg' || rawDiet === 'non_veg' || rawDiet === 'any' ? rawDiet : 'any'

  const travelMode: TravelMode =
    rawTravel === 'walk' || rawTravel === 'two_wheeler' || rawTravel === 'taxi'
      ? rawTravel
      : 'two_wheeler'

  const hasValidCoords =
    Number.isFinite(rawLat) &&
    Number.isFinite(rawLng) &&
    rawLat >= -90 &&
    rawLat <= 90 &&
    rawLng >= -180 &&
    rawLng <= 180 &&
    sp.has('lat') &&
    sp.has('lng')

  const source =
    rawSource === 'gps' || rawSource === 'map_pick' || rawSource === 'default'
      ? rawSource
      : 'default'

  return {
    budget,
    people,
    diet,
    travelMode,
    includeDrinks: sp.get('drinks') === '1',
    origin: hasValidCoords
      ? {
          lat: rawLat,
          lng: rawLng,
          label: sp.get('loc') || PONDA_CENTER.label,
          source,
        }
      : PONDA_CENTER,
  }
}
