import { describe, expect, it } from 'vitest'
import {
  buildSuggestedMeals,
  calculateTax,
  calculateTravelCost,
  classifyBudgetStatus,
  daysSinceChecked,
  estimatePlaceOuting,
  estimateRoadDistanceKm,
} from './cost'
import type { Place, SearchParams, TravelRates } from '../types/domain'

const BASE_RATES: TravelRates = {
  twoWheelerPerKm: 2.5,
  taxiMinFare: 150,
  taxiPerKm: 25,
  taxiHighMultiplier: 1.25,
  distanceRoadFactor: 1.3,
}

const ORIGIN = {
  lat: 15.4034,
  lng: 74.0152,
  label: 'Ponda Bus Stand',
  source: 'default' as const,
}

function makePlace(overrides: Partial<Place>): Place {
  return {
    id: 'test-place',
    name: 'Test Place',
    placeType: 'restaurant',
    area: 'Ponda',
    address: 'Ponda, Goa',
    lat: 15.4034,
    lng: 74.0152,
    hours: [{ open: '10:00', close: '22:00' }],
    gstRate: 5,
    alcoholTaxRate: 22,
    pricesIncludeTax: false,
    fssaiRating: null,
    isVegOnly: false,
    isSample: true,
    sections: [{ id: 'sec-1', name: 'Mains', sortOrder: 1 }],
    items: [
      {
        id: 'dish-1',
        sectionId: 'sec-1',
        name: 'Thali',
        dishRole: 'main',
        isVeg: true,
        isAlcohol: false,
        serves: 1,
        currentPrice: 200,
        lastCheckedAt: new Date().toISOString(),
        checkCount: 1,
        isAvailable: true,
      },
    ],
    ...overrides,
  }
}

describe('jsr cost calculations', () => {
  it('estimates road distance as straight-line x 1.3', () => {
    const sameSpot = estimateRoadDistanceKm(15.4034, 74.0152, 15.4034, 74.0152)
    expect(sameSpot).toBe(0)

    // ~11.1 km per 0.1 deg latitude -> x 1.3 ≈ 14.4 km
    const north = estimateRoadDistanceKm(15.4, 74.0, 15.5, 74.0, 1.3)
    expect(north).toBeGreaterThan(14)
    expect(north).toBeLessThan(15)
  })

  it('calculates travel costs for walk, two-wheeler, and taxi', () => {
    expect(calculateTravelCost(4, 'walk', BASE_RATES)).toEqual({ low: 0, high: 0 })
    expect(calculateTravelCost(4, 'two_wheeler', BASE_RATES)).toEqual({ low: 20, high: 20 })

    // Short trip hits minimum taxi fare (150 each way -> 300 round trip, 375 high)
    expect(calculateTravelCost(2, 'taxi', BASE_RATES)).toEqual({ low: 300, high: 375 })

    // Longer trip (12 km * 25 = 300 each way -> 600 round trip, 750 high)
    expect(calculateTravelCost(12, 'taxi', BASE_RATES)).toEqual({ low: 600, high: 750 })
  })

  it('matches the prompt ₹800 / 2 people test case (Place A red, Place B green)', () => {
    const search: SearchParams = {
      budget: 800,
      people: 2,
      diet: 'any',
      travelMode: 'taxi',
      includeDrinks: false,
      origin: ORIGIN,
    }

    // Place A: food ₹400 (2 x ₹200), taxi ₹300 each way (distance 12 km -> ₹600 round trip), tax included -> ₹1,000 -> red ('over')
    const placeA = makePlace({
      id: 'place-a',
      name: 'Place A',
      lat: 15.4865, // ~9.2 km straight -> ~12 km road -> 12 * 25 = ₹300 each way
      lng: 74.0152,
      pricesIncludeTax: true,
      items: [
        {
          id: 'a1',
          sectionId: 'sec-1',
          name: 'Meal',
          dishRole: 'main',
          isVeg: true,
          isAlcohol: false,
          serves: 1,
          currentPrice: 200,
          lastCheckedAt: new Date().toISOString(),
          checkCount: 1,
          isAvailable: true,
        },
      ],
    })

    const estA = estimatePlaceOuting(placeA, search, {
      ...BASE_RATES,
      taxiHighMultiplier: 1.0,
    })
    expect(estA.breakdown.foodLow).toBe(400)
    expect(estA.breakdown.taxLow).toBe(0)
    expect(estA.breakdown.travelLow).toBe(600)
    expect(estA.breakdown.totalLow).toBe(1000)
    expect(estA.status).toBe('over')

    // Place B: food ₹550 (2 x ₹275), walking ₹0, tax included -> ₹550 -> green ('fits')
    const placeB = makePlace({
      id: 'place-b',
      name: 'Place B',
      lat: ORIGIN.lat,
      lng: ORIGIN.lng,
      pricesIncludeTax: true,
      items: [
        {
          id: 'b1',
          sectionId: 'sec-1',
          name: 'Meal',
          dishRole: 'main',
          isVeg: true,
          isAlcohol: false,
          serves: 1,
          currentPrice: 275,
          lastCheckedAt: new Date().toISOString(),
          checkCount: 1,
          isAvailable: true,
        },
      ],
    })

    const estB = estimatePlaceOuting(
      placeB,
      { ...search, travelMode: 'walk' },
      BASE_RATES,
    )
    expect(estB.breakdown.foodLow).toBe(550)
    expect(estB.breakdown.travelLow).toBe(0)
    expect(estB.breakdown.totalLow).toBe(550)
    expect(estB.status).toBe('fits')
  })

  it('taxes food with restaurant GST and alcohol separately with alcohol rate (never GST on alcohol)', () => {
    const place = makePlace({
      gstRate: 5,
      alcoholTaxRate: 22,
      pricesIncludeTax: false,
    })
    // Food 400 * 5% = 20; Alcohol 200 * 22% = 44 -> Total tax = 64
    expect(calculateTax(400, 200, place)).toBe(64)

    // Hotel restaurant 18% GST
    const hotel = makePlace({ gstRate: 18, alcoholTaxRate: 22, pricesIncludeTax: false })
    expect(calculateTax(500, 0, hotel)).toBe(90)

    // Tax already included
    const incl = makePlace({ gstRate: 18, alcoholTaxRate: 22, pricesIncludeTax: true })
    expect(calculateTax(500, 200, incl)).toBe(0)
  })

  it('classifies fits / tight / over budget thresholds accurately', () => {
    expect(classifyBudgetStatus(500, 750, 800)).toBe('fits')
    expect(classifyBudgetStatus(700, 900, 800)).toBe('tight')
    expect(classifyBudgetStatus(850, 950, 800)).toBe('over')
  })

  it('handles shared dishes using serves value and suggests 2-3 fitting meals', () => {
    const place = makePlace({
      pricesIncludeTax: true,
      items: [
        {
          id: 'm1',
          sectionId: 'sec-1',
          name: 'Shared Pizza',
          dishRole: 'main',
          isVeg: true,
          isAlcohol: false,
          serves: 2,
          currentPrice: 280,
          lastCheckedAt: new Date().toISOString(),
          checkCount: 3,
          isAvailable: true,
        },
        {
          id: 'm2',
          sectionId: 'sec-1',
          name: 'Pasta Bowl',
          dishRole: 'main',
          isVeg: true,
          isAlcohol: false,
          serves: 1,
          currentPrice: 220,
          lastCheckedAt: new Date().toISOString(),
          checkCount: 2,
          isAvailable: true,
        },
        {
          id: 'd1',
          sectionId: 'sec-1',
          name: 'Cold Coffee',
          dishRole: 'drink',
          isVeg: true,
          isAlcohol: false,
          serves: 1,
          currentPrice: 80,
          lastCheckedAt: new Date().toISOString(),
          checkCount: 2,
          isAvailable: true,
        },
      ],
    })

    const meals = buildSuggestedMeals(
      place,
      {
        budget: 700,
        people: 2,
        diet: 'veg',
        travelMode: 'walk',
        includeDrinks: false,
        origin: ORIGIN,
      },
      BASE_RATES,
    )

    expect(meals.length).toBeGreaterThanOrEqual(2)
    expect(meals[0].foodCost).toBe(280) // 1 shared pizza serves 2!
    expect(meals.every((m) => m.fitsBudget)).toBe(true)
  })

  it('computes days since checked accurately', () => {
    const now = new Date('2026-12-24T12:00:00Z')
    const thirtyFiveDaysAgo = new Date('2026-11-19T12:00:00Z').toISOString()
    expect(daysSinceChecked(thirtyFiveDaysAgo, now)).toBe(35)
  })
})
