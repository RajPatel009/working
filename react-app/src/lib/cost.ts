import { DEFAULT_TRAVEL_RATES } from '../data/samplePlaces'
import type {
  BudgetStatus,
  CostBreakdown,
  DietFilter,
  MenuItem,
  OpeningWindow,
  Place,
  PlaceEstimate,
  SearchParams,
  SuggestedMeal,
  SuggestedMealItem,
  TravelMode,
  TravelRates,
} from '../types/domain'

const EARTH_RADIUS_KM = 6371

const toRad = (deg: number): number => (deg * Math.PI) / 180

/**
 * Straight-line Haversine distance multiplied by road factor (default 1.3 in Phase 1).
 */
export function estimateRoadDistanceKm(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
  roadFactor = DEFAULT_TRAVEL_RATES.distanceRoadFactor,
): number {
  const dLat = toRad(toLat - fromLat)
  const dLng = toRad(toLng - fromLng)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(fromLat)) *
      Math.cos(toRad(toLat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  const straightKm = EARTH_RADIUS_KM * c
  return Math.round(straightKm * roadFactor * 10) / 10
}

/**
 * Round-trip travel cost estimate for walk, own two-wheeler, or taxi.
 */
export function calculateTravelCost(
  distanceOneWayKm: number,
  mode: TravelMode,
  rates: TravelRates = DEFAULT_TRAVEL_RATES,
): { low: number; high: number } {
  if (mode === 'walk') {
    return { low: 0, high: 0 }
  }

  if (mode === 'two_wheeler') {
    const roundTrip = Math.round(distanceOneWayKm * 2 * rates.twoWheelerPerKm)
    return { low: roundTrip, high: roundTrip }
  }

  const oneWayBase = Math.max(rates.taxiMinFare, distanceOneWayKm * rates.taxiPerKm)
  const low = Math.round(oneWayBase * 2)
  const high = Math.round(oneWayBase * 2 * rates.taxiHighMultiplier)
  return { low, high }
}

function effectivePerPersonCost(item: MenuItem): number {
  const serves = item.serves > 0 ? item.serves : 1
  return item.currentPrice / serves
}

export function filterItemsByDiet(items: MenuItem[], diet: DietFilter): MenuItem[] {
  const available = items.filter((item) => item.isAvailable)
  if (diet === 'veg') {
    return available.filter((item) => item.isVeg)
  }
  return available
}

/**
 * Computes cheapest ("low") and typical ("high") meal prices before tax.
 */
export function estimateFoodAndDrinkCost(
  place: Place,
  people: number,
  diet: DietFilter,
  includeDrinks: boolean,
): {
  foodLow: number
  foodHigh: number
  alcoholLow: number
  alcoholHigh: number
  matchesDiet: boolean
  cheapestSummary: string
  typicalSummary: string
} {
  const eligible = filterItemsByDiet(place.items, diet)
  const mains = eligible.filter((item) => !item.isAlcohol && item.dishRole === 'main')

  if (diet === 'non_veg' && !mains.some((item) => !item.isVeg)) {
    return {
      foodLow: 0,
      foodHigh: 0,
      alcoholLow: 0,
      alcoholHigh: 0,
      matchesDiet: false,
      cheapestSummary: '',
      typicalSummary: '',
    }
  }

  if (mains.length === 0) {
    return {
      foodLow: 0,
      foodHigh: 0,
      alcoholLow: 0,
      alcoholHigh: 0,
      matchesDiet: false,
      cheapestSummary: '',
      typicalSummary: '',
    }
  }

  const sortedMains = [...mains].sort(
    (a, b) => effectivePerPersonCost(a) - effectivePerPersonCost(b),
  )

  const cheapestMain = sortedMains[0]
  const lowUnits = Math.ceil(people / Math.max(1, cheapestMain.serves))
  const foodLow = Math.round(lowUnits * cheapestMain.currentPrice)

  const typicalPool =
    diet === 'non_veg'
      ? sortedMains.filter((item) => !item.isVeg)
      : sortedMains
  const typicalIndex = Math.min(
    typicalPool.length - 1,
    Math.floor(typicalPool.length * 0.65),
  )
  const typicalMain = typicalPool[typicalIndex] ?? cheapestMain
  const highUnits = Math.ceil(people / Math.max(1, typicalMain.serves))
  const foodHigh = Math.max(foodLow, Math.round(highUnits * typicalMain.currentPrice))

  let alcoholLow = 0
  let alcoholHigh = 0
  let drinkNote = ''

  if (includeDrinks) {
    const drinks = eligible.filter((item) => item.dishRole === 'drink')
    if (drinks.length > 0) {
      const sortedDrinks = [...drinks].sort((a, b) => a.currentPrice - b.currentPrice)
      const lowDrink = sortedDrinks[0]
      const highDrink = sortedDrinks[sortedDrinks.length - 1]
      const lowDrinkCost = lowDrink.currentPrice * people
      const highDrinkCost = highDrink.currentPrice * people

      if (lowDrink.isAlcohol) {
        alcoholLow += lowDrinkCost
      } else {
        drinkNote = ` + ${lowDrink.name}`
      }
      if (highDrink.isAlcohol) {
        alcoholHigh += highDrinkCost
      }

      return {
        foodLow: foodLow + (lowDrink.isAlcohol ? 0 : lowDrinkCost),
        foodHigh: foodHigh + (highDrink.isAlcohol ? 0 : highDrinkCost),
        alcoholLow,
        alcoholHigh,
        matchesDiet: true,
        cheapestSummary: `${lowUnits}x ${cheapestMain.name}${lowDrink.isAlcohol ? ` + ${people}x ${lowDrink.name}` : drinkNote}`,
        typicalSummary: `${highUnits}x ${typicalMain.name} + ${people}x ${highDrink.name}`,
      }
    }
  }

  return {
    foodLow,
    foodHigh,
    alcoholLow,
    alcoholHigh,
    matchesDiet: true,
    cheapestSummary: `${lowUnits}x ${cheapestMain.name}`,
    typicalSummary: `${highUnits}x ${typicalMain.name}`,
  }
}

/**
 * Computes tax for food (restaurant GST) and alcohol (separate alcohol tax) unless already included.
 * Never adds service charge automatically.
 */
export function calculateTax(
  foodAmount: number,
  alcoholAmount: number,
  place: Pick<Place, 'gstRate' | 'alcoholTaxRate' | 'pricesIncludeTax'>,
): number {
  if (place.pricesIncludeTax) {
    return 0
  }
  const foodTax = (foodAmount * place.gstRate) / 100
  const alcoholTax = (alcoholAmount * place.alcoholTaxRate) / 100
  return Math.round(foodTax + alcoholTax)
}

export function classifyBudgetStatus(
  totalLow: number,
  totalHigh: number,
  budget: number,
): BudgetStatus {
  if (totalHigh <= budget) return 'fits'
  if (totalLow <= budget) return 'tight'
  return 'over'
}

export function isPlaceOpenAt(hours: OpeningWindow[], now: Date = new Date()): boolean {
  if (hours.length === 0) return true
  const istString = now.toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  })
  const [hStr, mStr] = istString.split(':')
  const currentMins = Number(hStr) * 60 + Number(mStr)

  return hours.some((window) => {
    const [oh, om] = window.open.split(':').map(Number)
    const [ch, cm] = window.close.split(':').map(Number)
    const openMins = oh * 60 + om
    const closeMins = ch * 60 + cm
    if (closeMins >= openMins) {
      return currentMins >= openMins && currentMins <= closeMins
    }
    return currentMins >= openMins || currentMins <= closeMins
  })
}

export function daysSinceChecked(isoDate: string, now: Date = new Date()): number {
  const checkedMs = new Date(isoDate).getTime()
  if (!Number.isFinite(checkedMs)) return 0
  const diffDays = Math.floor((now.getTime() - checkedMs) / (1000 * 60 * 60 * 24))
  return Math.max(0, diffDays)
}

export function estimatePlaceOuting(
  place: Place,
  params: SearchParams,
  rates: TravelRates = DEFAULT_TRAVEL_RATES,
  now: Date = new Date(),
): PlaceEstimate {
  const distanceKmEstimate = estimateRoadDistanceKm(
    params.origin.lat,
    params.origin.lng,
    place.lat,
    place.lng,
    rates.distanceRoadFactor,
  )
  const travel = calculateTravelCost(distanceKmEstimate, params.travelMode, rates)
  const meal = estimateFoodAndDrinkCost(
    place,
    params.people,
    params.diet,
    params.includeDrinks,
  )

  const taxLow = calculateTax(meal.foodLow, meal.alcoholLow, place)
  const taxHigh = calculateTax(meal.foodHigh, meal.alcoholHigh, place)

  const foodTotalLow = meal.foodLow + meal.alcoholLow
  const foodTotalHigh = meal.foodHigh + meal.alcoholHigh

  const totalLow = foodTotalLow + taxLow + travel.low
  const totalHigh = foodTotalHigh + taxHigh + travel.high

  const breakdown: CostBreakdown = {
    foodLow: foodTotalLow,
    foodHigh: foodTotalHigh,
    taxLow,
    taxHigh,
    travelLow: travel.low,
    travelHigh: travel.high,
    totalLow,
    totalHigh,
    distanceKmEstimate,
  }

  return {
    place,
    breakdown,
    status: classifyBudgetStatus(totalLow, totalHigh, params.budget),
    isOpenNow: isPlaceOpenAt(place.hours, now),
    matchesDiet: meal.matchesDiet,
    hasAlcoholOption: place.items.some((item) => item.isAlcohol && item.isAvailable),
    cheapestSummary: meal.cheapestSummary,
    typicalSummary: meal.typicalSummary,
  }
}

/**
 * Builds 2-3 concrete meal combinations for the Place page.
 * Returns meals that fit the budget when possible, or the single cheapest fallback meal if over budget.
 */
export function buildSuggestedMeals(
  place: Place,
  params: SearchParams,
  rates: TravelRates = DEFAULT_TRAVEL_RATES,
): SuggestedMeal[] {
  const distanceKm = estimateRoadDistanceKm(
    params.origin.lat,
    params.origin.lng,
    place.lat,
    place.lng,
    rates.distanceRoadFactor,
  )
  const travel = calculateTravelCost(distanceKm, params.travelMode, rates)
  const eligible = filterItemsByDiet(place.items, params.diet)

  const mains = eligible
    .filter((item) => !item.isAlcohol && item.dishRole === 'main')
    .sort((a, b) => effectivePerPersonCost(a) - effectivePerPersonCost(b))

  if (mains.length === 0) return []

  const extras = eligible
    .filter((item) => !item.isAlcohol && (item.dishRole === 'starter' || item.dishRole === 'side' || item.dishRole === 'dessert'))
    .sort((a, b) => a.currentPrice - b.currentPrice)

  const drinks = eligible
    .filter((item) => item.dishRole === 'drink')
    .sort((a, b) => a.currentPrice - b.currentPrice)

  const makeCombo = (
    id: string,
    label: string,
    comboItems: SuggestedMealItem[],
  ): SuggestedMeal => {
    let foodSubtotal = 0
    let alcoholSubtotal = 0
    for (const entry of comboItems) {
      const lineTotal = entry.item.currentPrice * entry.quantity
      if (entry.item.isAlcohol) {
        alcoholSubtotal += lineTotal
      } else {
        foodSubtotal += lineTotal
      }
    }
    const taxCost = calculateTax(foodSubtotal, alcoholSubtotal, place)
    const foodCost = foodSubtotal + alcoholSubtotal
    const totalLow = foodCost + taxCost + travel.low
    const totalHigh = foodCost + taxCost + travel.high

    return {
      id,
      label,
      items: comboItems,
      foodCost,
      taxCost,
      travelLow: travel.low,
      travelHigh: travel.high,
      totalLow,
      totalHigh,
      fitsBudget: totalLow <= params.budget,
    }
  }

  const candidates: SuggestedMeal[] = []

  // Option 1: Budget saver (cheapest main covering everyone)
  const cheapestMain = mains[0]
  const cheapestQty = Math.ceil(params.people / Math.max(1, cheapestMain.serves))
  const saverItems: SuggestedMealItem[] = [{ item: cheapestMain, quantity: cheapestQty }]
  if (params.includeDrinks && drinks[0]) {
    saverItems.push({ item: drinks[0], quantity: params.people })
  }
  candidates.push(makeCombo('meal-saver', 'Budget saver', saverItems))

  // Option 2: Popular / Upgraded main (if a different main exists)
  const midMain = mains[Math.min(mains.length - 1, Math.ceil((mains.length - 1) / 2))]
  if (midMain && midMain.id !== cheapestMain.id) {
    const midQty = Math.ceil(params.people / Math.max(1, midMain.serves))
    const classicItems: SuggestedMealItem[] = [{ item: midMain, quantity: midQty }]
    if (params.includeDrinks && drinks[0]) {
      classicItems.push({ item: drinks[0], quantity: params.people })
    }
    candidates.push(makeCombo('meal-classic', 'Balanced pick', classicItems))
  } else if (extras[0]) {
    const extraQty = Math.ceil(params.people / Math.max(1, extras[0].serves))
    candidates.push(
      makeCombo('meal-plus-side', 'Main + shared side', [
        { item: cheapestMain, quantity: cheapestQty },
        { item: extras[0], quantity: extraQty },
      ]),
    )
  }

  // Option 3: Treat meal (main + drink or starter, or top main)
  const topMain = mains[mains.length - 1]
  const topQty = Math.ceil(params.people / Math.max(1, topMain.serves))
  const treatItems: SuggestedMealItem[] = [{ item: topMain, quantity: topQty }]
  if (drinks[0] && !params.includeDrinks) {
    treatItems.push({ item: drinks[0], quantity: params.people })
  } else if (extras[0]) {
    treatItems.push({
      item: extras[0],
      quantity: Math.ceil(params.people / Math.max(1, extras[0].serves)),
    })
  }
  if (
    treatItems.length > 1 ||
    topMain.id !== cheapestMain.id
  ) {
    candidates.push(makeCombo('meal-treat', 'Full outing', treatItems))
  }

  const fitting = candidates.filter((c) => c.fitsBudget)
  if (fitting.length > 0) {
    return fitting.slice(0, 3)
  }
  return [candidates[0]]
}

export function formatRupees(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}

export function formatRupeeRange(low: number, high: number): string {
  if (Math.round(low) === Math.round(high)) {
    return formatRupees(low)
  }
  return `${formatRupees(low)} – ${formatRupees(high)}`
}
