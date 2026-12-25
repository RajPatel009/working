import { createContext, useContext } from 'react'
import type {
  ExtractedMenuDraftItem,
  MenuItem,
  Place,
  Submission,
  TravelRates,
  UserProfile,
} from '../types/domain'

export type SavePlaceInput = Omit<Place, 'id' | 'sections' | 'items'> & { id?: string }

export interface DataStoreValue {
  isLiveBackend: boolean
  loading: boolean
  error: string | null
  places: Place[]
  travelRates: TravelRates
  profile: UserProfile | null
  submissions: Submission[]

  refreshData: () => Promise<void>
  signInWithPassword: (email: string, password: string) => Promise<void>
  signUpWithPassword: (email: string, password: string) => Promise<void>
  signInWithMagicLink: (email: string) => Promise<void>
  signInDemo: (role: 'user' | 'admin') => void
  signOut: () => Promise<void>

  submitPriceConfirm: (placeId: string, item: MenuItem) => Promise<void>
  submitPriceChange: (
    placeId: string,
    item: MenuItem,
    proposedPrice: number,
    note: string,
  ) => Promise<void>
  submitMenuPhoto: (
    placeId: string,
    photoBlob: Blob,
    photoDataUrl: string,
    note: string,
  ) => Promise<void>

  reviewSubmission: (submissionId: string, decision: 'approved' | 'rejected') => Promise<void>
  savePlace: (placeInput: SavePlaceInput) => Promise<string>
  addMenuItem: (
    placeId: string,
    sectionName: string,
    item: Omit<MenuItem, 'id' | 'sectionId' | 'lastCheckedAt' | 'checkCount'>,
  ) => Promise<void>
  saveTravelRates: (rates: TravelRates) => Promise<void>
  extractMenuDraft: (imageBase64: string, mimeType: string) => Promise<ExtractedMenuDraftItem[]>
  publishExtractedDraft: (placeId: string, items: ExtractedMenuDraftItem[]) => Promise<void>
  importCsvPlaces: (imported: Place[]) => Promise<void>
  deleteAllSamplePlaces: () => Promise<void>
}

export const DataStoreContext = createContext<DataStoreValue | null>(null)

export function useDataStore(): DataStoreValue {
  const ctx = useContext(DataStoreContext)
  if (!ctx) throw new Error('useDataStore must be used inside DataStoreProvider')
  return ctx
}
