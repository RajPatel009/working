import { describe, expect, it } from 'vitest'
import { SAMPLE_PLACES } from '../data/samplePlaces'
import { exportPlacesToCsv, importPlacesFromCsv } from './csv'

describe('CSV export & import', () => {
  it('round-trips places and menu items cleanly', () => {
    const sampleSubset = SAMPLE_PLACES.slice(0, 3)
    const csv = exportPlacesToCsv(sampleSubset)
    const restored = importPlacesFromCsv(csv)

    expect(restored).toHaveLength(3)
    expect(restored[0].name).toBe(sampleSubset[0].name)
    expect(restored[0].items.length).toBe(sampleSubset[0].items.length)
    expect(restored[0].items[0].currentPrice).toBe(sampleSubset[0].items[0].currentPrice)
    expect(restored[1].pricesIncludeTax).toBe(sampleSubset[1].pricesIncludeTax)
  })
})
