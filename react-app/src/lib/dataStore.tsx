import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { DEFAULT_TRAVEL_RATES, SAMPLE_PLACES } from '../data/samplePlaces'
import { DataStoreContext, type SavePlaceInput } from './dataStoreContext'
import { isSupabaseConfigured, supabase } from './supabase'
import type {
  DishRole,
  ExtractedMenuDraftItem,
  MenuItem,
  Place,
  Submission,
  TravelRates,
  UserProfile,
} from '../types/domain'

const STORAGE_KEYS = {
  places: 'jsr_local_places_v1',
  rates: 'jsr_local_rates_v1',
  submissions: 'jsr_local_submissions_v1',
  profile: 'jsr_local_profile_v1',
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore quota errors in restricted browsers
  }
}

export function DataStoreProvider({ children }: { children: ReactNode }) {
  const [places, setPlaces] = useState<Place[]>(() =>
    isSupabaseConfigured ? [] : readJson(STORAGE_KEYS.places, SAMPLE_PLACES),
  )
  const [travelRates, setTravelRates] = useState<TravelRates>(() =>
    isSupabaseConfigured ? DEFAULT_TRAVEL_RATES : readJson(STORAGE_KEYS.rates, DEFAULT_TRAVEL_RATES),
  )
  const [submissions, setSubmissions] = useState<Submission[]>(() =>
    isSupabaseConfigured ? [] : readJson(STORAGE_KEYS.submissions, []),
  )
  const [profile, setProfile] = useState<UserProfile | null>(() =>
    isSupabaseConfigured ? null : readJson<UserProfile | null>(STORAGE_KEYS.profile, null),
  )
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)
  const [error, setError] = useState<string | null>(null)

  const refreshData = useCallback(async () => {
    if (!supabase) {
      setPlaces(readJson(STORAGE_KEYS.places, SAMPLE_PLACES))
      setTravelRates(readJson(STORAGE_KEYS.rates, DEFAULT_TRAVEL_RATES))
      setSubmissions(readJson(STORAGE_KEYS.submissions, []))
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const [{ data: placeRows, error: pErr }, { data: secRows }, { data: itemRows }, { data: rateRow }] =
        await Promise.all([
          supabase.from('places').select('*').order('name'),
          supabase.from('menu_sections').select('*').order('sort_order'),
          supabase.from('menu_items').select('*').order('name'),
          supabase.from('travel_rates').select('*').eq('id', 1).maybeSingle(),
        ])

      if (pErr) throw pErr

      const mappedPlaces: Place[] = (placeRows ?? []).map((p) => {
        const pSecs = (secRows ?? [])
          .filter((s) => s.place_id === p.id)
          .map((s) => ({ id: s.id, name: s.name, sortOrder: s.sort_order }))
        const pItems = (itemRows ?? [])
          .filter((i) => i.place_id === p.id)
          .map((i) => ({
            id: i.id,
            sectionId: i.section_id,
            name: i.name,
            dishRole: i.dish_role as DishRole,
            isVeg: Boolean(i.is_veg),
            isAlcohol: Boolean(i.is_alcohol),
            serves: Number(i.serves) || 1,
            currentPrice: Number(i.current_price) || 0,
            lastCheckedAt: String(i.last_checked_at),
            checkCount: Number(i.check_count) || 1,
            isAvailable: Boolean(i.is_available),
          }))

        return {
          id: p.id,
          name: p.name,
          placeType: p.place_type,
          area: p.area,
          address: p.address,
          lat: Number(p.lat),
          lng: Number(p.lng),
          hours: Array.isArray(p.hours) ? p.hours : [],
          gstRate: Number(p.gst_rate),
          alcoholTaxRate: Number(p.alcohol_tax_rate),
          pricesIncludeTax: Boolean(p.prices_include_tax),
          fssaiRating: p.fssai_rating ?? null,
          isVegOnly: Boolean(p.is_veg_only),
          isPublished: Boolean(p.is_published),
          isSample: Boolean(p.is_sample),
          sections: pSecs,
          items: pItems,
        }
      })

      setPlaces(mappedPlaces)

      if (rateRow) {
        setTravelRates({
          twoWheelerPerKm: Number(rateRow.two_wheeler_per_km),
          taxiMinFare: Number(rateRow.taxi_min_fare),
          taxiPerKm: Number(rateRow.taxi_per_km),
          taxiHighMultiplier: Number(rateRow.taxi_high_multiplier),
          distanceRoadFactor: Number(rateRow.distance_road_factor),
        })
      }

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()

        if (prof) {
          setProfile({
            id: prof.id,
            email: prof.email,
            displayName: prof.display_name,
            role: prof.role === 'admin' ? 'admin' : 'user',
            points: Number(prof.points) || 0,
          })
        }

        const { data: subRows } = await supabase
          .from('submissions')
          .select('*')
          .order('created_at', { ascending: false })

        setSubmissions(
          (subRows ?? []).map((s) => ({
            id: s.id,
            userId: s.user_id,
            placeId: s.place_id,
            menuItemId: s.menu_item_id,
            submissionType: s.submission_type,
            proposedPrice: s.proposed_price !== null ? Number(s.proposed_price) : null,
            note: s.note,
            photoDataUrl: null,
            photoPath: s.photo_path,
            status: s.status,
            pointsAwarded: Number(s.points_awarded) || 0,
            createdAt: s.created_at,
          })),
        )
      } else {
        setProfile(null)
        setSubmissions([])
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!supabase) return
    queueMicrotask(() => {
      void refreshData()
    })
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      void refreshData()
    })
    return () => {
      listener.subscription.unsubscribe()
    }
  }, [refreshData])

  const requireSignedIn = (): UserProfile => {
    if (!profile) throw new Error('Please sign in first.')
    return profile
  }

  const requireAdmin = (): UserProfile => {
    const p = requireSignedIn()
    if (p.role !== 'admin') throw new Error('Only admins can publish or edit prices.')
    return p
  }

  const signInWithPassword = async (email: string, password: string) => {
    if (!supabase) throw new Error('Use demo login when Supabase is not configured.')
    const { error: err } = await supabase.auth.signInWithPassword({ email, password })
    if (err) throw err
    await refreshData()
  }

  const signUpWithPassword = async (email: string, password: string) => {
    if (!supabase) throw new Error('Use demo login when Supabase is not configured.')
    const { error: err } = await supabase.auth.signUp({ email, password })
    if (err) throw err
    await refreshData()
  }

  const signInWithMagicLink = async (email: string) => {
    if (!supabase) throw new Error('Use demo login when Supabase is not configured.')
    const { error: err } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin + '/auth' },
    })
    if (err) throw err
  }

  const signInDemo = (role: 'user' | 'admin') => {
    const next: UserProfile = {
      id: role === 'admin' ? 'demo-admin' : 'demo-user',
      email: role === 'admin' ? 'admin@jsr-ponda.local' : 'student@jsr-ponda.local',
      displayName: role === 'admin' ? 'Ponda Admin (Demo)' : 'GEC Student (Demo)',
      role,
      points: role === 'admin' ? 120 : 15,
    }
    setProfile(next)
    writeJson(STORAGE_KEYS.profile, next)
  }

  const signOut = async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    setProfile(null)
    writeJson(STORAGE_KEYS.profile, null)
  }

  const checkLocalRateLimit = (userId: string) => {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000
    const recent = submissions.filter(
      (s) => s.userId === userId && new Date(s.createdAt).getTime() >= cutoff,
    )
    if (recent.length >= 15) {
      throw new Error('Daily submission limit (15/day) reached. Try again tomorrow.')
    }
  }

  const submitPriceConfirm = async (placeId: string, item: MenuItem) => {
    const user = requireSignedIn()
    if (supabase) {
      const { error: err } = await supabase.from('submissions').insert({
        user_id: user.id,
        place_id: placeId,
        menu_item_id: item.id,
        submission_type: 'confirm_price',
        proposed_price: item.currentPrice,
        status: 'pending',
        points_awarded: 0,
      })
      if (err) throw err
      await refreshData()
      return
    }

    checkLocalRateLimit(user.id)
    const placeName = places.find((p) => p.id === placeId)?.name
    const nextSub: Submission = {
      id: `sub-${Date.now()}`,
      userId: user.id,
      userName: user.displayName,
      placeId,
      placeName,
      menuItemId: item.id,
      menuItemName: item.name,
      submissionType: 'confirm_price',
      proposedPrice: item.currentPrice,
      note: 'Confirmed price in person',
      photoDataUrl: null,
      photoPath: null,
      status: 'pending',
      pointsAwarded: 0,
      createdAt: new Date().toISOString(),
    }
    const next = [nextSub, ...submissions]
    setSubmissions(next)
    writeJson(STORAGE_KEYS.submissions, next)
  }

  const submitPriceChange = async (
    placeId: string,
    item: MenuItem,
    proposedPrice: number,
    note: string,
  ) => {
    const user = requireSignedIn()
    if (supabase) {
      const { error: err } = await supabase.from('submissions').insert({
        user_id: user.id,
        place_id: placeId,
        menu_item_id: item.id,
        submission_type: 'change_price',
        proposed_price: proposedPrice,
        note: note || null,
        status: 'pending',
        points_awarded: 0,
      })
      if (err) throw err
      await refreshData()
      return
    }

    checkLocalRateLimit(user.id)
    const placeName = places.find((p) => p.id === placeId)?.name
    const nextSub: Submission = {
      id: `sub-${Date.now()}`,
      userId: user.id,
      userName: user.displayName,
      placeId,
      placeName,
      menuItemId: item.id,
      menuItemName: item.name,
      submissionType: 'change_price',
      proposedPrice,
      note: note || null,
      photoDataUrl: null,
      photoPath: null,
      status: 'pending',
      pointsAwarded: 0,
      createdAt: new Date().toISOString(),
    }
    const next = [nextSub, ...submissions]
    setSubmissions(next)
    writeJson(STORAGE_KEYS.submissions, next)
  }

  const submitMenuPhoto = async (
    placeId: string,
    photoBlob: Blob,
    photoDataUrl: string,
    note: string,
  ) => {
    const user = requireSignedIn()
    if (supabase) {
      const path = `${user.id}/${placeId}-${Date.now()}.jpg`
      const { error: upErr } = await supabase.storage
        .from('menu-photos')
        .upload(path, photoBlob, { contentType: 'image/jpeg', upsert: false })
      if (upErr) throw upErr

      const { error: err } = await supabase.from('submissions').insert({
        user_id: user.id,
        place_id: placeId,
        submission_type: 'menu_photo',
        note: note || null,
        photo_path: path,
        status: 'pending',
        points_awarded: 0,
      })
      if (err) throw err
      await refreshData()
      return
    }

    checkLocalRateLimit(user.id)
    const placeName = places.find((p) => p.id === placeId)?.name
    const nextSub: Submission = {
      id: `sub-${Date.now()}`,
      userId: user.id,
      userName: user.displayName,
      placeId,
      placeName,
      menuItemId: null,
      submissionType: 'menu_photo',
      proposedPrice: null,
      note: note || 'Uploaded menu photo',
      photoDataUrl,
      photoPath: null,
      status: 'pending',
      pointsAwarded: 0,
      createdAt: new Date().toISOString(),
    }
    const next = [nextSub, ...submissions]
    setSubmissions(next)
    writeJson(STORAGE_KEYS.submissions, next)
  }

  const reviewSubmission = async (
    submissionId: string,
    decision: 'approved' | 'rejected',
  ) => {
    const admin = requireAdmin()
    const sub = submissions.find((s) => s.id === submissionId)
    if (!sub) return

    const points =
      decision === 'approved'
        ? sub.submissionType === 'menu_photo'
          ? 20
          : sub.submissionType === 'change_price'
            ? 10
            : 5
        : 0

    if (supabase) {
      if (decision === 'approved' && sub.menuItemId) {
        const nowIso = new Date().toISOString()
        const { data: currentItem } = await supabase
          .from('menu_items')
          .select('current_price, check_count')
          .eq('id', sub.menuItemId)
          .single()

        const nextPrice =
          sub.submissionType === 'change_price' && sub.proposedPrice !== null
            ? sub.proposedPrice
            : Number(currentItem?.current_price ?? 0)

        await supabase
          .from('menu_items')
          .update({
            current_price: nextPrice,
            last_checked_at: nowIso,
            check_count: Number(currentItem?.check_count ?? 0) + 1,
          })
          .eq('id', sub.menuItemId)

        // Append-only price history
        await supabase.from('price_checks').insert({
          menu_item_id: sub.menuItemId,
          place_id: sub.placeId,
          price: nextPrice,
          check_type: sub.submissionType === 'change_price' ? 'updated' : 'confirmed',
          verified_by: sub.userId,
          checked_at: nowIso,
        })
      }

      await supabase
        .from('submissions')
        .update({
          status: decision,
          points_awarded: points,
          reviewed_by: admin.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', submissionId)

      if (decision === 'approved') {
        const { data: submitter } = await supabase
          .from('profiles')
          .select('points')
          .eq('id', sub.userId)
          .single()
        await supabase
          .from('profiles')
          .update({ points: Number(submitter?.points ?? 0) + points })
          .eq('id', sub.userId)
      }

      await refreshData()
      return
    }

    // Local preview mode update
    const nowIso = new Date().toISOString()
    if (decision === 'approved' && sub.menuItemId) {
      const nextPlaces = places.map((p) => {
        if (p.id !== sub.placeId) return p
        return {
          ...p,
          items: p.items.map((item) => {
            if (item.id !== sub.menuItemId) return item
            const nextPrice =
              sub.submissionType === 'change_price' && sub.proposedPrice !== null
                ? sub.proposedPrice
                : item.currentPrice
            return {
              ...item,
              currentPrice: nextPrice,
              lastCheckedAt: nowIso,
              checkCount: item.checkCount + 1,
            }
          }),
        }
      })
      setPlaces(nextPlaces)
      writeJson(STORAGE_KEYS.places, nextPlaces)
    }

    const nextSubs = submissions.map((s) =>
      s.id === submissionId ? { ...s, status: decision, pointsAwarded: points } : s,
    )
    setSubmissions(nextSubs)
    writeJson(STORAGE_KEYS.submissions, nextSubs)

    if (decision === 'approved' && profile && sub.userId === profile.id) {
      const updatedProfile = { ...profile, points: profile.points + points }
      setProfile(updatedProfile)
      writeJson(STORAGE_KEYS.profile, updatedProfile)
    }
  }

  const savePlace = async (placeInput: SavePlaceInput): Promise<string> => {
    requireAdmin()
    if (supabase) {
      const row = {
        name: placeInput.name,
        place_type: placeInput.placeType,
        area: placeInput.area,
        address: placeInput.address,
        lat: placeInput.lat,
        lng: placeInput.lng,
        hours: placeInput.hours,
        gst_rate: placeInput.gstRate,
        alcohol_tax_rate: placeInput.alcoholTaxRate,
        prices_include_tax: placeInput.pricesIncludeTax,
        fssai_rating: placeInput.fssaiRating,
        is_veg_only: placeInput.isVegOnly,
        is_published: true,
        is_sample: placeInput.isSample,
      }
      if (placeInput.id) {
        const { error: err } = await supabase.from('places').update(row).eq('id', placeInput.id)
        if (err) throw err
        await refreshData()
        return placeInput.id
      }
      const { data, error: err } = await supabase.from('places').insert(row).select('id').single()
      if (err) throw err
      await refreshData()
      return data.id as string
    }

    const id = placeInput.id || `place-${Date.now()}`
    const existing = places.find((p) => p.id === id)
    const nextPlace: Place = {
      ...placeInput,
      id,
      isPublished: true,
      sections: existing?.sections ?? [{ id: `${id}-sec-1`, name: 'Mains', sortOrder: 1 }],
      items: existing?.items ?? [],
    }
    const next = existing
      ? places.map((p) => (p.id === id ? nextPlace : p))
      : [nextPlace, ...places]
    setPlaces(next)
    writeJson(STORAGE_KEYS.places, next)
    return id
  }

  const addMenuItem = async (
    placeId: string,
    sectionName: string,
    item: Omit<MenuItem, 'id' | 'sectionId' | 'lastCheckedAt' | 'checkCount'>,
  ) => {
    const admin = requireAdmin()
    const nowIso = new Date().toISOString()

    if (supabase) {
      let { data: sec } = await supabase
        .from('menu_sections')
        .select('id')
        .eq('place_id', placeId)
        .eq('name', sectionName)
        .maybeSingle()

      if (!sec) {
        const { data: createdSec, error: secErr } = await supabase
          .from('menu_sections')
          .insert({ place_id: placeId, name: sectionName, sort_order: 1 })
          .select('id')
          .single()
        if (secErr) throw secErr
        sec = createdSec
      }

      const { data: createdItem, error: itemErr } = await supabase
        .from('menu_items')
        .insert({
          place_id: placeId,
          section_id: sec.id,
          name: item.name,
          dish_role: item.dishRole,
          is_veg: item.isVeg,
          is_alcohol: item.isAlcohol,
          serves: item.serves,
          current_price: item.currentPrice,
          last_checked_at: nowIso,
          check_count: 1,
          is_available: item.isAvailable,
          is_sample: false,
        })
        .select('id')
        .single()
      if (itemErr) throw itemErr

      await supabase.from('price_checks').insert({
        menu_item_id: createdItem.id,
        place_id: placeId,
        price: item.currentPrice,
        check_type: 'initial',
        verified_by: admin.id,
        checked_at: nowIso,
      })

      await refreshData()
      return
    }

    const nextPlaces = places.map((p) => {
      if (p.id !== placeId) return p
      let sec = p.sections.find((s) => s.name.toLowerCase() === sectionName.toLowerCase())
      const nextSections = [...p.sections]
      if (!sec) {
        sec = {
          id: `${placeId}-sec-${Date.now()}`,
          name: sectionName,
          sortOrder: nextSections.length + 1,
        }
        nextSections.push(sec)
      }
      const newItem: MenuItem = {
        ...item,
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sectionId: sec.id,
        lastCheckedAt: nowIso,
        checkCount: 1,
      }
      return { ...p, sections: nextSections, items: [...p.items, newItem] }
    })

    setPlaces(nextPlaces)
    writeJson(STORAGE_KEYS.places, nextPlaces)
  }

  const saveTravelRates = async (rates: TravelRates) => {
    requireAdmin()
    if (supabase) {
      const { error: err } = await supabase
        .from('travel_rates')
        .update({
          two_wheeler_per_km: rates.twoWheelerPerKm,
          taxi_min_fare: rates.taxiMinFare,
          taxi_per_km: rates.taxiPerKm,
          taxi_high_multiplier: rates.taxiHighMultiplier,
          distance_road_factor: rates.distanceRoadFactor,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1)
      if (err) throw err
      await refreshData()
      return
    }

    setTravelRates(rates)
    writeJson(STORAGE_KEYS.rates, rates)
  }

  const extractMenuDraft = async (
    imageBase64: string,
    mimeType: string,
  ): Promise<ExtractedMenuDraftItem[]> => {
    requireAdmin()
    if (supabase) {
      const { data, error: err } = await supabase.functions.invoke('extract-menu', {
        body: { imageBase64, mimeType },
      })
      if (err) throw err
      return (data?.items ?? []) as ExtractedMenuDraftItem[]
    }

    // Local preview draft sample when Edge Function is not connected yet
    return [
      {
        sectionName: 'Thalis & Mains',
        name: 'Extracted Veg Thali (Draft)',
        price: 130,
        isVeg: true,
        isAlcohol: false,
        dishRole: 'main',
        serves: 1,
      },
      {
        sectionName: 'Thalis & Mains',
        name: 'Extracted Fish Curry Rice (Draft)',
        price: 230,
        isVeg: false,
        isAlcohol: false,
        dishRole: 'main',
        serves: 1,
      },
      {
        sectionName: 'Starters',
        name: 'Extracted Masala Papad (Draft)',
        price: 50,
        isVeg: true,
        isAlcohol: false,
        dishRole: 'starter',
        serves: 1,
      },
    ]
  }

  const publishExtractedDraft = async (
    placeId: string,
    drafts: ExtractedMenuDraftItem[],
  ) => {
    requireAdmin()
    for (const d of drafts) {
      if (!d.name.trim() || d.price < 0) continue
      await addMenuItem(placeId, d.sectionName || 'Menu', {
        name: d.name.trim(),
        dishRole: d.dishRole,
        isVeg: d.isVeg,
        isAlcohol: d.isAlcohol,
        serves: Math.max(1, d.serves),
        currentPrice: Math.round(d.price),
        isAvailable: true,
      })
    }
  }

  const importCsvPlaces = async (imported: Place[]) => {
    requireAdmin()
    if (supabase) {
      for (const p of imported) {
        const createdId = await savePlace({
          name: p.name,
          placeType: p.placeType,
          area: p.area,
          address: p.address,
          lat: p.lat,
          lng: p.lng,
          hours: p.hours,
          gstRate: p.gstRate,
          alcoholTaxRate: p.alcoholTaxRate,
          pricesIncludeTax: p.pricesIncludeTax,
          fssaiRating: p.fssaiRating,
          isVegOnly: p.isVegOnly,
          isSample: p.isSample,
        })
        const secMap = new Map(p.sections.map((s) => [s.id, s.name]))
        for (const item of p.items) {
          await addMenuItem(createdId, secMap.get(item.sectionId) ?? 'Menu', {
            name: item.name,
            dishRole: item.dishRole,
            isVeg: item.isVeg,
            isAlcohol: item.isAlcohol,
            serves: item.serves,
            currentPrice: item.currentPrice,
            isAvailable: item.isAvailable,
          })
        }
      }
      await refreshData()
      return
    }

    const merged = [...places]
    for (const incoming of imported) {
      const idx = merged.findIndex((p) => p.id === incoming.id)
      if (idx >= 0) {
        merged[idx] = incoming
      } else {
        merged.push(incoming)
      }
    }
    setPlaces(merged)
    writeJson(STORAGE_KEYS.places, merged)
  }

  const deleteAllSamplePlaces = async () => {
    requireAdmin()
    if (supabase) {
      const { error: err } = await supabase.from('places').delete().eq('is_sample', true)
      if (err) throw err
      await refreshData()
      return
    }

    const filtered = places.filter((p) => !p.isSample)
    setPlaces(filtered)
    writeJson(STORAGE_KEYS.places, filtered)
  }

  return (
    <DataStoreContext.Provider
      value={{
        isLiveBackend: isSupabaseConfigured,
        loading,
        error,
        places,
        travelRates,
        profile,
        submissions,
        refreshData,
        signInWithPassword,
        signUpWithPassword,
        signInWithMagicLink,
        signInDemo,
        signOut,
        submitPriceConfirm,
        submitPriceChange,
        submitMenuPhoto,
        reviewSubmission,
        savePlace,
        addMenuItem,
        saveTravelRates,
        extractMenuDraft,
        publishExtractedDraft,
        importCsvPlaces,
        deleteAllSamplePlaces,
      }}
    >
      {children}
    </DataStoreContext.Provider>
  )
}
