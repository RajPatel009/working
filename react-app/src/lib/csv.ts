import type { DishRole, Place, PlaceType } from '../types/domain'

const CSV_HEADERS = [
  'place_id',
  'place_name',
  'place_type',
  'area',
  'address',
  'lat',
  'lng',
  'gst_rate',
  'alcohol_tax_rate',
  'prices_include_tax',
  'fssai_rating',
  'is_veg_only',
  'is_sample',
  'section_name',
  'item_id',
  'item_name',
  'dish_role',
  'is_veg',
  'is_alcohol',
  'serves',
  'current_price',
  'last_checked_at',
  'check_count',
  'is_available',
] as const

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function exportPlacesToCsv(places: Place[]): string {
  const rows: string[] = [CSV_HEADERS.join(',')]

  for (const place of places) {
    const sectionMap = new Map(place.sections.map((s) => [s.id, s.name]))
    if (place.items.length === 0) {
      rows.push(
        [
          place.id,
          place.name,
          place.placeType,
          place.area,
          place.address,
          place.lat,
          place.lng,
          place.gstRate,
          place.alcoholTaxRate,
          place.pricesIncludeTax,
          place.fssaiRating ?? '',
          place.isVegOnly,
          place.isSample,
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
          '',
        ]
          .map(escapeCsvCell)
          .join(','),
      )
      continue
    }

    for (const item of place.items) {
      rows.push(
        [
          place.id,
          place.name,
          place.placeType,
          place.area,
          place.address,
          place.lat,
          place.lng,
          place.gstRate,
          place.alcoholTaxRate,
          place.pricesIncludeTax,
          place.fssaiRating ?? '',
          place.isVegOnly,
          place.isSample,
          sectionMap.get(item.sectionId) ?? 'Menu',
          item.id,
          item.name,
          item.dishRole,
          item.isVeg,
          item.isAlcohol,
          item.serves,
          item.currentPrice,
          item.lastCheckedAt,
          item.checkCount,
          item.isAvailable,
        ]
          .map(escapeCsvCell)
          .join(','),
      )
    }
  }

  return rows.join('\n')
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    const next = text[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"'
        i += 1
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cell += ch
      }
      continue
    }

    if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i += 1
      row.push(cell)
      if (row.some((c) => c.trim() !== '')) {
        rows.push(row)
      }
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }

  row.push(cell)
  if (row.some((c) => c.trim() !== '')) {
    rows.push(row)
  }

  return rows
}

const VALID_PLACE_TYPES = new Set<PlaceType>([
  'restaurant',
  'cafe',
  'bar',
  'hotel_restaurant',
  'dhaba',
  'food_stall',
])

const VALID_DISH_ROLES = new Set<DishRole>([
  'main',
  'starter',
  'side',
  'bread_rice',
  'drink',
  'dessert',
])

export function importPlacesFromCsv(csvText: string): Place[] {
  const rows = parseCsvRows(csvText)
  if (rows.length < 2) return []

  const header = rows[0].map((h) => h.trim())
  const idx = (col: string) => header.indexOf(col)
  const placeMap = new Map<string, Place>()

  for (let r = 1; r < rows.length; r += 1) {
    const cols = rows[r]
    const get = (col: string) => {
      const i = idx(col)
      return i >= 0 ? (cols[i] ?? '').trim() : ''
    }

    const placeId = get('place_id') || `import-${r}`
    const placeName = get('place_name')
    if (!placeName) continue

    let place = placeMap.get(placeId)
    if (!place) {
      const rawType = get('place_type') as PlaceType
      place = {
        id: placeId,
        name: placeName,
        placeType: VALID_PLACE_TYPES.has(rawType) ? rawType : 'restaurant',
        area: get('area') || 'Ponda, Goa',
        address: get('address') || 'Ponda, Goa',
        lat: Number(get('lat')) || 15.4034,
        lng: Number(get('lng')) || 74.0152,
        hours: [{ open: '10:00', close: '22:30' }],
        gstRate: Number(get('gst_rate')) || 5,
        alcoholTaxRate: Number(get('alcohol_tax_rate')) || 22,
        pricesIncludeTax: get('prices_include_tax') === 'true',
        fssaiRating: get('fssai_rating') || null,
        isVegOnly: get('is_veg_only') === 'true',
        isPublished: true,
        isSample: get('is_sample') === 'true',
        sections: [],
        items: [],
      }
      placeMap.set(placeId, place)
    }

    const itemName = get('item_name')
    if (!itemName) continue

    const sectionName = get('section_name') || 'Menu'
    let section = place.sections.find((s) => s.name === sectionName)
    if (!section) {
      section = {
        id: `${placeId}-sec-${place.sections.length + 1}`,
        name: sectionName,
        sortOrder: place.sections.length + 1,
      }
      place.sections.push(section)
    }

    const rawRole = get('dish_role') as DishRole
    place.items.push({
      id: get('item_id') || `${placeId}-item-${place.items.length + 1}`,
      sectionId: section.id,
      name: itemName,
      dishRole: VALID_DISH_ROLES.has(rawRole) ? rawRole : 'main',
      isVeg: get('is_veg') !== 'false',
      isAlcohol: get('is_alcohol') === 'true',
      serves: Math.max(1, Number(get('serves')) || 1),
      currentPrice: Math.max(0, Number(get('current_price')) || 0),
      lastCheckedAt: get('last_checked_at') || new Date().toISOString(),
      checkCount: Math.max(1, Number(get('check_count')) || 1),
      isAvailable: get('is_available') !== 'false',
    })
  }

  return Array.from(placeMap.values())
}
