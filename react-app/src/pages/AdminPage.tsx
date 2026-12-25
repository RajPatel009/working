import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  Download,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { en } from '../i18n/en'
import { exportPlacesToCsv, importPlacesFromCsv } from '../lib/csv'
import { useDataStore } from '../lib/dataStoreContext'
import { stripExifAndResize } from '../lib/imageClean'
import type {
  DishRole,
  ExtractedMenuDraftItem,
  PlaceType,
  TravelRates,
} from '../types/domain'

type AdminTab = 'queue' | 'places' | 'ai' | 'rates' | 'csv'

export function AdminPage() {
  const {
    isLiveBackend,
    profile,
    places,
    travelRates,
    submissions,
    reviewSubmission,
    savePlace,
    addMenuItem,
    saveTravelRates,
    extractMenuDraft,
    publishExtractedDraft,
    importCsvPlaces,
    deleteAllSamplePlaces,
  } = useDataStore()

  const [tab, setTab] = useState<AdminTab>('queue')
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  // Place editor state
  const [placeName, setPlaceName] = useState('')
  const [placeType, setPlaceType] = useState<PlaceType>('restaurant')
  const [area, setArea] = useState('Ponda')
  const [address, setAddress] = useState('')
  const [lat, setLat] = useState('15.4034')
  const [lng, setLng] = useState('74.0152')
  const [gstRate, setGstRate] = useState('5')
  const [alcoholTaxRate, setAlcoholTaxRate] = useState('22')
  const [pricesIncludeTax, setPricesIncludeTax] = useState(false)
  const [fssaiRating, setFssaiRating] = useState('')
  const [isVegOnly, setIsVegOnly] = useState(false)

  // Add dish state
  const [selectedPlaceId, setSelectedPlaceId] = useState(places[0]?.id ?? '')
  const [sectionName, setSectionName] = useState('Thalis & Mains')
  const [dishName, setDishName] = useState('')
  const [dishPrice, setDishPrice] = useState('150')
  const [dishRole, setDishRole] = useState<DishRole>('main')
  const [dishServes, setDishServes] = useState('1')
  const [dishVeg, setDishVeg] = useState(true)
  const [dishAlcohol, setDishAlcohol] = useState(false)

  // Travel rates form
  const [ratesForm, setRatesForm] = useState<TravelRates>(travelRates)

  // AI menu extraction state
  const [aiTargetPlaceId, setAiTargetPlaceId] = useState(places[0]?.id ?? '')
  const [aiPreviewUrl, setAiPreviewUrl] = useState<string | null>(null)
  const [aiMime, setAiMime] = useState('image/jpeg')
  const [aiDrafts, setAiDrafts] = useState<ExtractedMenuDraftItem[]>([])

  if (!profile || profile.role !== 'admin') {
    return (
      <main className="page-pad container page-narrow">
        <div className="state-box">
          <strong>{en.admin.notAuthorized}</strong>
          <Link className="link-btn" to="/auth?next=/admin">
            {en.nav.signIn}
          </Link>
        </div>
      </main>
    )
  }

  const pendingSubmissions = submissions.filter((s) => s.status === 'pending')

  const runAction = async (fn: () => Promise<void>, okMessage: string) => {
    setNotice(null)
    setBusy(true)
    try {
      await fn()
      setNotice({ kind: 'ok', text: okMessage })
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Action failed',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleSavePlace = (e: React.FormEvent) => {
    e.preventDefault()
    void runAction(async () => {
      const id = await savePlace({
        name: placeName.trim(),
        placeType,
        area: area.trim() || 'Ponda',
        address: address.trim() || 'Ponda, Goa',
        lat: Number(lat) || 15.4034,
        lng: Number(lng) || 74.0152,
        hours: [{ open: '10:00', close: '22:30' }],
        gstRate: Number(gstRate) || 0,
        alcoholTaxRate: Number(alcoholTaxRate) || 0,
        pricesIncludeTax,
        fssaiRating: fssaiRating.trim() || null,
        isVegOnly,
        isSample: false,
      })
      setSelectedPlaceId(id)
      setAiTargetPlaceId(id)
      setPlaceName('')
      setAddress('')
      setFssaiRating('')
    }, 'Place saved and published.')
  }

  const handleAddDish = (e: React.FormEvent) => {
    e.preventDefault()
    const targetId = selectedPlaceId || places[0]?.id
    if (!targetId) return
    void runAction(async () => {
      await addMenuItem(targetId, sectionName.trim() || 'Menu', {
        name: dishName.trim(),
        dishRole,
        isVeg: dishVeg,
        isAlcohol: dishAlcohol,
        serves: Math.max(1, Number(dishServes) || 1),
        currentPrice: Math.max(0, Number(dishPrice) || 0),
        isAvailable: true,
      })
      setDishName('')
    }, 'Dish added to menu.')
  }

  const handleAiPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setNotice(null)
    try {
      const cleaned = await stripExifAndResize(file)
      setAiPreviewUrl(cleaned.dataUrl)
      setAiMime(cleaned.mimeType)
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Invalid photo',
      })
    }
  }

  const handleRunAiExtract = () => {
    if (!aiPreviewUrl) return
    void runAction(async () => {
      const rows = await extractMenuDraft(aiPreviewUrl, aiMime)
      setAiDrafts(rows)
    }, 'Menu draft extracted. Review and correct before publishing.')
  }

  const handlePublishAiDrafts = () => {
    const targetId = aiTargetPlaceId || places[0]?.id
    if (!targetId || aiDrafts.length === 0) return
    void runAction(async () => {
      await publishExtractedDraft(targetId, aiDrafts)
      setAiDrafts([])
      setAiPreviewUrl(null)
    }, 'Approved draft dishes published to place menu.')
  }

  const handleExportCsv = () => {
    const csv = exportPlacesToCsv(places)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'jsr-ponda-places.csv'
    a.click()
    URL.revokeObjectURL(url)
    setNotice({ kind: 'ok', text: 'Exported CSV file.' })
  }

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const parsed = importPlacesFromCsv(text)
    if (parsed.length === 0) {
      setNotice({ kind: 'err', text: 'No valid rows found in CSV.' })
      return
    }
    void runAction(
      () => importCsvPlaces(parsed),
      `Imported ${parsed.length} places from CSV.`,
    )
    e.target.value = ''
  }

  return (
    <main className="page-pad container stack-md">
      <div className="summary-bar" style={{ flexWrap: 'wrap' }}>
        <h1 style={{ margin: 0, fontSize: '1.4rem' }}>{en.admin.title}</h1>
        <div className="filter-scroll">
          {(
            [
              { id: 'queue', label: `${en.admin.tabs.queue} (${pendingSubmissions.length})` },
              { id: 'places', label: en.admin.tabs.places },
              { id: 'ai', label: en.admin.tabs.aiImport },
              { id: 'rates', label: en.admin.tabs.rates },
              { id: 'csv', label: en.admin.tabs.csv },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              className={`chip-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div
          className={notice.kind === 'err' ? 'error-text' : 'status-badge status-fits'}
          style={{ borderRadius: 10, padding: '12px 14px', whiteSpace: 'normal' }}
          role="status"
        >
          {notice.text}
        </div>
      )}

      {tab === 'queue' && (
        <section className="card stack-sm">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{en.admin.tabs.queue}</h2>
          {pendingSubmissions.length === 0 ? (
            <p className="helper-note">{en.admin.emptyQueue}</p>
          ) : (
            pendingSubmissions.map((sub) => (
              <div key={sub.id} className="mini-stat stack-sm" style={{ padding: 12 }}>
                <div className="summary-bar" style={{ marginBottom: 0 }}>
                  <strong>
                    {sub.submissionType} • {sub.placeName ?? sub.placeId}
                  </strong>
                  <span className="helper-note">{new Date(sub.createdAt).toLocaleString()}</span>
                </div>
                {sub.menuItemName && <div>Dish: {sub.menuItemName}</div>}
                {sub.proposedPrice !== null && <div>Proposed price: ₹{sub.proposedPrice}</div>}
                {sub.note && <div className="helper-note">Note: {sub.note}</div>}
                {sub.photoDataUrl && (
                  <img
                    src={sub.photoDataUrl}
                    alt="Uploaded menu submission"
                    style={{ maxWidth: 260, borderRadius: 8, border: '1px solid var(--border)' }}
                  />
                )}
                <div className="loc-actions">
                  <button
                    type="button"
                    className="primary-btn"
                    style={{ minHeight: 44, fontSize: '0.95rem' }}
                    disabled={busy}
                    onClick={() =>
                      void runAction(
                        () => reviewSubmission(sub.id, 'approved'),
                        'Submission approved and points awarded.',
                      )
                    }
                  >
                    <Check size={16} />
                    {en.admin.approveBtn}
                  </button>
                  <button
                    type="button"
                    className="secondary-btn"
                    disabled={busy}
                    onClick={() =>
                      void runAction(
                        () => reviewSubmission(sub.id, 'rejected'),
                        'Submission rejected.',
                      )
                    }
                  >
                    <X size={16} />
                    {en.admin.rejectBtn}
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {tab === 'places' && (
        <div className="search-grid-2">
          <form className="card stack-sm" onSubmit={handleSavePlace}>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{en.admin.addPlaceTitle}</h2>
            <input
              type="text"
              required
              className="text-input"
              placeholder="Place name"
              value={placeName}
              onChange={(e) => setPlaceName(e.target.value)}
            />
            <select
              className="text-input"
              value={placeType}
              onChange={(e) => setPlaceType(e.target.value as PlaceType)}
            >
              {Object.entries(en.placeTypes).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
            <input
              type="text"
              className="text-input"
              placeholder="Area (e.g. Farmagudi, Ponda)"
              value={area}
              onChange={(e) => setArea(e.target.value)}
            />
            <input
              type="text"
              className="text-input"
              placeholder="Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <div className="loc-actions">
              <input
                type="number"
                step="any"
                className="text-input"
                placeholder="Latitude"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
              />
              <input
                type="number"
                step="any"
                className="text-input"
                placeholder="Longitude"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
              />
            </div>
            <div className="loc-actions">
              <label className="helper-note">
                Food GST %
                <input
                  type="number"
                  className="text-input"
                  value={gstRate}
                  onChange={(e) => setGstRate(e.target.value)}
                />
              </label>
              <label className="helper-note">
                Alcohol tax %
                <input
                  type="number"
                  className="text-input"
                  value={alcoholTaxRate}
                  onChange={(e) => setAlcoholTaxRate(e.target.value)}
                />
              </label>
            </div>
            <input
              type="text"
              className="text-input"
              placeholder="FSSAI rating (leave blank if unavailable)"
              value={fssaiRating}
              onChange={(e) => setFssaiRating(e.target.value)}
            />
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={pricesIncludeTax}
                onChange={(e) => setPricesIncludeTax(e.target.checked)}
              />
              <span>Menu prices already include tax</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={isVegOnly}
                onChange={(e) => setIsVegOnly(e.target.checked)}
              />
              <span>Pure Veg place</span>
            </label>
            <button type="submit" className="primary-btn" disabled={busy}>
              <Plus size={18} />
              {en.admin.savePlaceBtn}
            </button>
          </form>

          <form className="card stack-sm" onSubmit={handleAddDish}>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{en.admin.addDishTitle}</h2>
            <select
              className="text-input"
              value={selectedPlaceId}
              onChange={(e) => setSelectedPlaceId(e.target.value)}
            >
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              className="text-input"
              placeholder="Section (e.g. Thalis & Mains)"
              value={sectionName}
              onChange={(e) => setSectionName(e.target.value)}
            />
            <input
              type="text"
              required
              className="text-input"
              placeholder="Dish name"
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
            />
            <div className="loc-actions">
              <label className="helper-note">
                Price (₹)
                <input
                  type="number"
                  min={0}
                  required
                  className="text-input"
                  value={dishPrice}
                  onChange={(e) => setDishPrice(e.target.value)}
                />
              </label>
              <label className="helper-note">
                Serves
                <input
                  type="number"
                  min={1}
                  className="text-input"
                  value={dishServes}
                  onChange={(e) => setDishServes(e.target.value)}
                />
              </label>
            </div>
            <select
              className="text-input"
              value={dishRole}
              onChange={(e) => setDishRole(e.target.value as DishRole)}
            >
              <option value="main">Main</option>
              <option value="starter">Starter</option>
              <option value="side">Side</option>
              <option value="bread_rice">Bread / Rice</option>
              <option value="drink">Drink</option>
              <option value="dessert">Dessert</option>
            </select>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={dishVeg}
                onChange={(e) => setDishVeg(e.target.checked)}
              />
              <span>Vegetarian</span>
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={dishAlcohol}
                onChange={(e) => setDishAlcohol(e.target.checked)}
              />
              <span>Alcoholic drink</span>
            </label>
            <button type="submit" className="primary-btn" disabled={busy}>
              <Plus size={18} />
              {en.admin.saveDishBtn}
            </button>
          </form>
        </div>
      )}

      {tab === 'ai' && (
        <section className="card stack-md">
          <div>
            <h2 style={{ margin: '0 0 4px', fontSize: '1.15rem' }}>{en.admin.aiTitle}</h2>
            <p className="helper-note">{en.admin.aiSubtitle}</p>
            {!isLiveBackend && (
              <p className="helper-note" style={{ color: 'var(--sample-ink)', marginTop: 6 }}>
                {en.admin.aiDemoNote}
              </p>
            )}
          </div>

          <label className="field-label" style={{ marginBottom: 0 }}>
            {en.admin.aiPickPlace}
            <select
              className="text-input"
              style={{ marginTop: 6 }}
              value={aiTargetPlaceId}
              onChange={(e) => setAiTargetPlaceId(e.target.value)}
            >
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void handleAiPhotoSelect(e)}
          />

          {aiPreviewUrl && (
            <div className="stack-sm">
              <img
                src={aiPreviewUrl}
                alt="Menu upload preview"
                style={{ maxWidth: 280, borderRadius: 10, border: '1px solid var(--border)' }}
              />
              <button
                type="button"
                className="primary-btn"
                disabled={busy}
                onClick={handleRunAiExtract}
              >
                <Sparkles size={18} />
                {en.admin.aiExtractBtn}
              </button>
            </div>
          )}

          {aiDrafts.length > 0 && (
            <div className="stack-sm">
              <h3 style={{ margin: 0 }}>Draft dishes (edit before publishing)</h3>
              {aiDrafts.map((row, idx) => (
                <div key={idx} className="mini-stat stack-sm" style={{ padding: 10 }}>
                  <div className="search-grid-2">
                    <input
                      type="text"
                      className="text-input"
                      value={row.sectionName}
                      onChange={(e) =>
                        setAiDrafts((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, sectionName: e.target.value } : d)),
                        )
                      }
                    />
                    <input
                      type="text"
                      className="text-input"
                      value={row.name}
                      onChange={(e) =>
                        setAiDrafts((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, name: e.target.value } : d)),
                        )
                      }
                    />
                  </div>
                  <div className="loc-actions">
                    <input
                      type="number"
                      className="text-input"
                      value={row.price}
                      onChange={(e) =>
                        setAiDrafts((prev) =>
                          prev.map((d, i) => (i === idx ? { ...d, price: Number(e.target.value) } : d)),
                        )
                      }
                    />
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => setAiDrafts((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <Trash2 size={16} />
                      Remove
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                className="primary-btn"
                disabled={busy}
                onClick={handlePublishAiDrafts}
              >
                <Check size={18} />
                {en.admin.aiPublishBtn}
              </button>
            </div>
          )}
        </section>
      )}

      {tab === 'rates' && (
        <form
          className="card stack-sm"
          onSubmit={(e) => {
            e.preventDefault()
            void runAction(() => saveTravelRates(ratesForm), en.admin.ratesSaved)
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{en.admin.tabs.rates}</h2>
          <label className="field-label">
            Two-wheeler ₹/km
            <input
              type="number"
              step="0.5"
              className="text-input"
              value={ratesForm.twoWheelerPerKm}
              onChange={(e) =>
                setRatesForm({ ...ratesForm, twoWheelerPerKm: Number(e.target.value) })
              }
            />
          </label>
          <label className="field-label">
            Taxi minimum fare (each way, ₹)
            <input
              type="number"
              className="text-input"
              value={ratesForm.taxiMinFare}
              onChange={(e) =>
                setRatesForm({ ...ratesForm, taxiMinFare: Number(e.target.value) })
              }
            />
          </label>
          <label className="field-label">
            Taxi rate per km (₹)
            <input
              type="number"
              className="text-input"
              value={ratesForm.taxiPerKm}
              onChange={(e) =>
                setRatesForm({ ...ratesForm, taxiPerKm: Number(e.target.value) })
              }
            />
          </label>
          <label className="field-label">
            Taxi high-range multiplier (e.g. 1.25)
            <input
              type="number"
              step="0.05"
              className="text-input"
              value={ratesForm.taxiHighMultiplier}
              onChange={(e) =>
                setRatesForm({ ...ratesForm, taxiHighMultiplier: Number(e.target.value) })
              }
            />
          </label>
          <label className="field-label">
            Road distance multiplier (default 1.3)
            <input
              type="number"
              step="0.05"
              className="text-input"
              value={ratesForm.distanceRoadFactor}
              onChange={(e) =>
                setRatesForm({ ...ratesForm, distanceRoadFactor: Number(e.target.value) })
              }
            />
          </label>
          <button type="submit" className="primary-btn" disabled={busy}>
            {en.admin.saveRatesBtn}
          </button>
        </form>
      )}

      {tab === 'csv' && (
        <section className="card stack-md">
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{en.admin.tabs.csv}</h2>
          <button type="button" className="primary-btn" onClick={handleExportCsv}>
            <Download size={18} />
            {en.admin.csvExportAll}
          </button>

          <label className="mini-stat stack-sm" style={{ padding: 14 }}>
            <strong>
              <Upload size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              {en.admin.csvImportLabel}
            </strong>
            <input type="file" accept=".csv,text/csv" onChange={(e) => void handleImportCsv(e)} />
          </label>

          <button
            type="button"
            className="secondary-btn"
            style={{ borderColor: '#DC2626', color: '#991B1B' }}
            disabled={busy}
            onClick={() => {
              if (window.confirm(en.admin.deleteSampleConfirm)) {
                void runAction(deleteAllSamplePlaces, 'All SAMPLE places deleted.')
              }
            }}
          >
            <Trash2 size={18} />
            {en.admin.deleteSampleBtn}
          </button>
        </section>
      )}
    </main>
  )
}
