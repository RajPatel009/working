export type PlaceType =
  | 'restaurant'
  | 'cafe'
  | 'bar'
  | 'hotel_restaurant'
  | 'dhaba'
  | 'food_stall'

export type DietFilter = 'any' | 'veg' | 'non_veg'

export type TravelMode = 'walk' | 'two_wheeler' | 'taxi'

export type DishRole = 'main' | 'starter' | 'side' | 'bread_rice' | 'drink' | 'dessert'

export type BudgetStatus = 'fits' | 'tight' | 'over'

export interface Coordinates {
  lat: number
  lng: number
  label: string
  source: 'gps' | 'map_pick' | 'default'
}

export interface OpeningWindow {
  open: string // "HH:MM" 24h local IST
  close: string // "HH:MM" 24h local IST
}

export interface MenuItem {
  id: string
  sectionId: string
  name: string
  dishRole: DishRole
  isVeg: boolean
  isAlcohol: boolean
  serves: number
  currentPrice: number
  lastCheckedAt: string // ISO date
  checkCount: number
  isAvailable: boolean
}

export interface MenuSection {
  id: string
  name: string
  sortOrder: number
}

export interface Place {
  id: string
  name: string
  placeType: PlaceType
  area: string
  address: string
  lat: number
  lng: number
  hours: OpeningWindow[]
  gstRate: number
  alcoholTaxRate: number
  pricesIncludeTax: boolean
  fssaiRating: string | null
  isVegOnly: boolean
  isPublished?: boolean
  isSample: boolean
  sections: MenuSection[]
  items: MenuItem[]
}

export interface TravelRates {
  twoWheelerPerKm: number
  taxiMinFare: number
  taxiPerKm: number
  taxiHighMultiplier: number
  distanceRoadFactor: number
}

export interface SearchParams {
  budget: number
  people: number
  diet: DietFilter
  travelMode: TravelMode
  includeDrinks: boolean
  origin: Coordinates
}

export interface CostBreakdown {
  foodLow: number
  foodHigh: number
  taxLow: number
  taxHigh: number
  travelLow: number
  travelHigh: number
  totalLow: number
  totalHigh: number
  distanceKmEstimate: number
}

export interface PlaceEstimate {
  place: Place
  breakdown: CostBreakdown
  status: BudgetStatus
  isOpenNow: boolean
  matchesDiet: boolean
  hasAlcoholOption: boolean
  cheapestSummary: string
  typicalSummary: string
}

export interface SuggestedMealItem {
  item: MenuItem
  quantity: number
}

export interface SuggestedMeal {
  id: string
  label: string
  items: SuggestedMealItem[]
  foodCost: number
  taxCost: number
  travelLow: number
  travelHigh: number
  totalLow: number
  totalHigh: number
  fitsBudget: boolean
}

export type UserRole = 'user' | 'admin'

export interface UserProfile {
  id: string
  email: string
  displayName: string
  role: UserRole
  points: number
}

export type SubmissionType = 'confirm_price' | 'change_price' | 'menu_photo'
export type SubmissionStatus = 'pending' | 'approved' | 'rejected'

export interface Submission {
  id: string
  userId: string
  userName?: string
  placeId: string
  placeName?: string
  menuItemId: string | null
  menuItemName?: string
  submissionType: SubmissionType
  proposedPrice: number | null
  note: string | null
  photoDataUrl: string | null
  photoPath: string | null
  status: SubmissionStatus
  pointsAwarded: number
  createdAt: string
}

export interface ExtractedMenuDraftItem {
  sectionName: string
  name: string
  price: number
  isVeg: boolean
  isAlcohol: boolean
  dishRole: DishRole
  serves: number
}
