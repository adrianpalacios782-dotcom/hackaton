import { useMemo, useState } from 'react'
import {
  Clock,
  Compass,
  Heart,
  List,
  LocateFixed,
  Map as MapIcon,
  Search,
  Sparkles,
  Star,
} from 'lucide-react'
import { getTodayISO } from '../data/demoPlaces'
import {
  deriveOperationalStatus,
  useAvailability,
} from '../state/availabilityStore'
import type { Place, PlaceCategory, Zone } from '../types/velay'
import { calculateDistanceKm } from '../utils/velayMatch'
import { formatRelativeTime } from '../utils/velayVoiceParser'
import { OperationalStatusBadge } from './StatusBadge'

export interface ExploreInitialQuery {
  query?: string
  date?: string
  partySize?: number
  category?: 'Todas' | PlaceCategory
}

interface ExploreMapViewProps {
  initialQuery?: ExploreInitialQuery
  onOpenPlace: (placeId: string, context: { date: string; partySize: number }) => void
}

export function ExploreMapView({
  initialQuery,
  onOpenPlace,
}: ExploreMapViewProps) {
  const { places, favoriteIds, toggleFavorite, language } = useAvailability()
  const en = language === 'en'

  const [viewMode, setViewMode] = useState<'split' | 'list'>('split')
  const [query, setQuery] = useState(initialQuery?.query ?? '')
  const [zone, setZone] = useState<'Todas' | Zone>('Todas')
  const [category, setCategory] = useState<'Todas' | PlaceCategory>(
    initialQuery?.category ?? 'Todas',
  )
  const [date, setDate] = useState(initialQuery?.date ?? getTodayISO())
  const [partySize, setPartySize] = useState(initialQuery?.partySize ?? 2)
  const [maxBudget, setMaxBudget] = useState<number>(100)
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [onlyEmerging, setOnlyEmerging] = useState(false)
  const [selectedPinId, setSelectedPinId] = useState<string>(places[0]?.id ?? '')
  const [geoState, setGeoState] = useState<'idle' | 'prompt' | 'locating' | 'granted' | 'denied'>('idle')
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [geoMessage, setGeoMessage] = useState<string | null>(null)

  const handleRequestLocation = () => {
    setGeoMessage(null)
    if (!navigator.geolocation) {
      setGeoState('denied')
      setGeoMessage('Tu navegador no soporta geolocalización. Continuamos mostrando toda la ruta.')
      return
    }
    setGeoState('locating')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        })
        setGeoState('granted')
        setGeoMessage('Ubicación obtenida: resultados ordenados por proximidad real.')
      },
      () => {
        setGeoState('denied')
        setUserCoords(null)
        setGeoMessage('No se autorizó la ubicación GPS. Mostramos el orden editorial estándar.')
      },
      { enableHighAccuracy: false, timeout: 8000 },
    )
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = places.filter((p) => {
      if (zone !== 'Todas' && p.zone !== zone) return false
      if (category !== 'Todas' && p.category !== category) return false
      if (p.pricePerPersonBs > maxBudget) return false
      if (onlyAvailable && (!p.isOpen || p.spotsAvailable < partySize)) return false
      if (onlyEmerging && !p.isEmergingCommunity) return false
      if (q) {
        const text = [
          p.name,
          p.communityName,
          p.zone,
          p.category,
          ...p.dailyMenu,
        ]
          .join(' ')
          .toLowerCase()
        if (!text.includes(q)) return false
      }
      return true
    })

    if (userCoords) {
      return [...list].sort(
        (a, b) =>
          calculateDistanceKm(userCoords, a.coordinates) -
          calculateDistanceKm(userCoords, b.coordinates),
      )
    }
    return list
  }, [places, query, zone, category, maxBudget, onlyAvailable, onlyEmerging, partySize, userCoords])

  const selectedPin =
    filtered.find((p) => p.id === selectedPinId) ?? filtered[0] ?? places[0]

  // Conexiones territoriales visuales entre destinos reconocidos y comunidades emergentes cercanas
  const gatewayLinks: Array<{ from: Place; to: Place }> = useMemo(() => {
    const laEscondida = places.find((p) => p.id === 'quinta-la-escondida')
    const brigida = places.find((p) => p.id === 'comedor-dona-brigida')
    const molino = places.find((p) => p.id === 'vinedo-el-molino-viejo')
    const parrales = places.find((p) => p.id === 'bodega-los-parrales')
    const santaAnita = places.find((p) => p.id === 'vinedo-santa-anita')
    const links: Array<{ from: Place; to: Place }> = []
    if (laEscondida && brigida) links.push({ from: laEscondida, to: brigida })
    if (molino && parrales) links.push({ from: molino, to: parrales })
    if (molino && santaAnita) links.push({ from: molino, to: santaAnita })
    return links
  }, [places])

  return (
    <div className="topo-surface min-h-screen pb-24 pt-24 lg:pb-12">
      <div className="mx-auto max-w-[1440px] space-y-5 px-4 sm:px-6">
        {/* Cabecera + alternador Mapa / Listado + permiso explícito de ubicación */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#C8102E]">
              {en
                ? 'Rural Exploration · Bolivia / Tarija'
                : 'Exploración turística · Bolivia / Tarija'}
            </span>
            <h1 className="font-display mt-1 text-3xl font-bold text-[#191919]">
              {en
                ? 'Interactive Map & Live Availability in San Lorenzo & Tomatitas'
                : 'Mapa y disponibilidad en San Lorenzo y Tomatitas'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (geoState === 'granted') {
                  setUserCoords(null)
                  setGeoState('idle')
                  setGeoMessage(null)
                } else {
                  setGeoState(geoState === 'prompt' ? 'idle' : 'prompt')
                }
              }}
              className="vr-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs"
            >
              <LocateFixed className="h-3.5 w-3.5 text-[#C8102E]" aria-hidden="true" />
              {geoState === 'locating'
                ? 'Obteniendo GPS...'
                : geoState === 'granted'
                  ? 'Ordenado por distancia · Desactivar'
                  : en
                    ? 'Use my location'
                    : 'Usar mi ubicación'}
            </button>

            <div className="glass-mirror-paper inline-flex rounded-xl p-1">
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  viewMode === 'split'
                    ? 'bg-[#C8102E] text-[#FFFFFF]'
                    : 'text-[#191919]'
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
                Mapa
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  viewMode === 'list'
                    ? 'bg-[#C8102E] text-[#FFFFFF]'
                    : 'text-[#191919]'
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                Listado
              </button>
            </div>
          </div>
        </div>

        {/* Solicitud explícita de autorización antes de usar ubicación del visitante */}
        {geoState === 'prompt' && (
          <div className="glass-mirror-paper flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <p className="text-xs font-medium text-[#191919]">
              <strong>Autorización de ubicación:</strong> VelayRust solo usa tu ubicación
              aproximada para ordenar distancias en San Lorenzo y Tomatitas. Nunca se
              comparte con terceros.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleRequestLocation}
                className="glass-mirror-red rounded-xl px-3.5 py-2 text-xs"
              >
                Autorizar ubicación
              </button>
              <button
                type="button"
                onClick={() => {
                  setGeoState('idle')
                  setGeoMessage(null)
                }}
                className="vr-btn-secondary rounded-xl px-3.5 py-2 text-xs"
              >
                Continuar sin GPS
              </button>
            </div>
          </div>
        )}

        {geoMessage && geoState !== 'prompt' && (
          <div className="rounded-xl border border-[#191919]/15 bg-[#EAE5DC] px-4 py-2 text-xs font-semibold text-[#191919]">
            {geoMessage}
          </div>
        )}

        {/* Filtros flotantes Mirror Glass */}
        <section
          aria-label="Filtros de exploración turística"
          className="glass-mirror-paper rounded-3xl p-4"
        >
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
            <div className="glass-data-plate flex items-center gap-2 rounded-xl px-3 py-2 md:col-span-3">
              <Search className="h-4 w-4 text-[#191919]/55" aria-hidden="true" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar comunidad, plato, bodega..."
                className="w-full bg-transparent text-xs font-semibold text-[#191919] focus:outline-none"
              />
            </div>

            <select
              aria-label="Filtrar por municipio o comunidad"
              value={zone}
              onChange={(e) => setZone(e.target.value as 'Todas' | Zone)}
              className="glass-data-plate rounded-xl px-3 py-2 text-xs font-semibold text-[#191919] md:col-span-2"
            >
              <option value="Todas">Zona: San Lorenzo + Tomatitas</option>
              <option value="Tomatitas">Tomatitas</option>
              <option value="San Lorenzo">San Lorenzo</option>
            </select>

            <select
              aria-label="Filtrar por categoría"
              value={category}
              onChange={(e) => setCategory(e.target.value as 'Todas' | PlaceCategory)}
              className="glass-data-plate rounded-xl px-3 py-2 text-xs font-semibold text-[#191919] md:col-span-2"
            >
              <option value="Todas">Categoría: Todas</option>
              <option value="Comedor rural">Comedor rural</option>
              <option value="Viñedo familiar">Viñedo familiar</option>
              <option value="Bodega artesanal">Bodega artesanal</option>
              <option value="Quinta">Quinta</option>
            </select>

            <input
              aria-label="Fecha de visita"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="glass-data-plate rounded-xl px-3 py-2 text-xs font-semibold text-[#191919] md:col-span-2"
            />

            <div className="glass-data-plate flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold md:col-span-3">
              <span>Presupuesto ≤ Bs {maxBudget}</span>
              <input
                aria-label="Presupuesto máximo en bolivianos"
                type="range"
                min={45}
                max={100}
                step={5}
                value={maxBudget}
                onChange={(e) => setMaxBudget(Number(e.target.value))}
                className="w-24 accent-[#C8102E]"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#191919]/10 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="glass-data-plate inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold">
                <span>Personas:</span>
                <button
                  type="button"
                  onClick={() => setPartySize(Math.max(1, partySize - 1))}
                  className="font-bold"
                >
                  −
                </button>
                <span className="font-display tabular-nums font-bold">{partySize}</span>
                <button
                  type="button"
                  onClick={() => setPartySize(Math.min(20, partySize + 1))}
                  className="font-bold"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={() => setOnlyAvailable(!onlyAvailable)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  onlyAvailable
                    ? 'bg-[#C8102E] text-[#FFFFFF]'
                    : 'border border-[#191919]/20 bg-[#FFFFFF] text-[#191919]'
                }`}
              >
                Con cupo hoy ({partySize}+)
              </button>

              <button
                type="button"
                onClick={() => setOnlyEmerging(!onlyEmerging)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  onlyEmerging
                    ? 'bg-[#C8102E] text-[#FFFFFF]'
                    : 'border border-[#191919]/20 bg-[#FFFFFF] text-[#191919]'
                }`}
              >
                Solo comunidades emergentes
              </button>
            </div>

            <span className="text-xs font-semibold text-[#191919]/75">
              <strong className="font-display tabular-nums text-[#191919]">
                {filtered.length}
              </strong>{' '}
              experiencias · Datos demostrativos
            </span>
          </div>
        </section>

        {/* Mapa Topográfico Interactivo protagonista (cuando viewMode === 'split') */}
        {viewMode === 'split' && (
          <section
            aria-label="Mapa topográfico interactivo de San Lorenzo y Tomatitas"
            className="photo-lens-frame relative h-[440px] w-full overflow-hidden rounded-3xl bg-[#EAE5DC]"
          >
            {/* Mapa topográfico vectorial editorial con referencias reales de San Lorenzo y Tomatitas */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              {/* Curvas de nivel minimalistas */}
              <path
                d="M 0 18 Q 28 8, 56 22 T 100 14"
                fill="none"
                stroke="#191919"
                strokeOpacity="0.1"
                strokeWidth="0.3"
              />
              <path
                d="M 0 38 Q 35 28, 65 42 T 100 34"
                fill="none"
                stroke="#191919"
                strokeOpacity="0.1"
                strokeWidth="0.3"
              />
              <path
                d="M 0 60 Q 30 52, 62 66 T 100 58"
                fill="none"
                stroke="#191919"
                strokeOpacity="0.12"
                strokeWidth="0.3"
              />
              {/* Río Guadalquivir (referencia geográfica) */}
              <path
                d="M 5 88 C 25 78, 42 72, 58 76 C 74 80, 86 68, 96 62"
                fill="none"
                stroke="#191919"
                strokeOpacity="0.22"
                strokeWidth="1.2"
              />
              {/* Corredor referencial San Lorenzo -> Tomatitas */}
              <path
                d="M 48 16 C 46 36, 44 54, 40 76"
                fill="none"
                stroke="#191919"
                strokeOpacity="0.18"
                strokeWidth="0.5"
                strokeDasharray="1.5 1.5"
              />
              {/* Conexiones visuales entre destinos reconocidos y comunidades emergentes (no rutas trazadas) */}
              {gatewayLinks.map(({ from, to }) => (
                <line
                  key={`${from.id}-${to.id}`}
                  x1={from.mapPin.x}
                  y1={from.mapPin.y}
                  x2={to.mapPin.x}
                  y2={to.mapPin.y}
                  stroke="#C8102E"
                  strokeOpacity="0.55"
                  strokeWidth="0.45"
                  strokeDasharray="1.2 1.2"
                />
              ))}
            </svg>

            {/* Etiquetas geográficas limpias */}
            <span className="pointer-events-none absolute left-5 top-4 rounded-lg bg-[#191919]/85 px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-[#FFFFFF]">
              Norte · Valle de San Lorenzo
            </span>
            <span className="pointer-events-none absolute bottom-4 left-5 rounded-lg bg-[#191919]/85 px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-[#FFFFFF]">
              Sur · Ribera de Tomatitas / Río Guadalquivir
            </span>

            {/* Leyenda de marcadores flotante en cristal */}
            <div className="glass-mirror-light absolute right-4 top-4 hidden rounded-2xl p-2.5 text-[10px] font-bold text-[#191919] sm:block">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#191919]" /> Disponible
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#C8102E]" /> Completo (0)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full border-2 border-[#C8102E] bg-[#FFFFFF]" /> Emergente
                </span>
              </div>
              <p className="mt-1 text-[9px] font-medium text-[#191919]/70">
                Línea punteada: conexión territorial referencial (no ruta vial)
              </p>
            </div>

            {/* Marcadores ópticos interactivos */}
            {filtered.map((p) => {
              const isSelected = selectedPin?.id === p.id
              const isFull = !p.isOpen || p.spotsAvailable === 0
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPinId(p.id)}
                  style={{ left: `${p.mapPin.x}%`, top: `${p.mapPin.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1.5 font-display text-xs font-bold transition-transform ${
                    isSelected ? 'z-20 scale-110 ring-2 ring-[#FFFFFF]' : 'z-10 hover:scale-105'
                  } ${
                    isFull
                      ? 'glass-mirror-red'
                      : p.isEmergingCommunity
                        ? 'glass-mirror-paper border-[#C8102E] text-[#191919]'
                        : 'glass-mirror-smoked text-[#FFFFFF]'
                  }`}
                >
                  <span>
                    {p.isOpen ? `${p.spotsAvailable} cupos` : 'Cerrado'}
                  </span>
                </button>
              )
            })}

            {/* Tarjeta contextual flotante Mirror Glass del marcador seleccionado */}
            {selectedPin && (
              <div className="glass-mirror-light absolute bottom-4 right-4 z-30 w-[calc(100%-2rem)] max-w-sm rounded-2xl p-2.5">
                <div className="glass-data-plate flex gap-3 rounded-xl p-3">
                  <img
                    src={selectedPin.imageUrl}
                    alt={selectedPin.name}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate text-[10px] font-bold uppercase text-[#C8102E]">
                        {selectedPin.primaryReason}
                      </span>
                      <OperationalStatusBadge
                        status={deriveOperationalStatus(selectedPin)}
                      />
                    </div>
                    <h3 className="font-display mt-1 truncate text-sm font-bold text-[#191919]">
                      {selectedPin.name}
                    </h3>
                    <p className="text-[11px] text-[#191919]/75">
                      {selectedPin.communityName} · Bs {selectedPin.pricePerPersonBs}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenPlace(selectedPin.id, { date, partySize })}
                      className="glass-mirror-red mt-2 w-full rounded-lg py-1.5 text-xs"
                    >
                      {!selectedPin.isOpen || selectedPin.spotsAvailable === 0
                        ? 'Ver alternativas VelayMatch'
                        : 'Abrir ficha y reservar'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Listado editorial con tarjetas fotográficas Mirror Glass */}
        <section
          aria-label="Resultados de establecimientos"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
        >
          {filtered.map((place) => {
            const status = deriveOperationalStatus(place)
            const isFav = favoriteIds.includes(place.id)
            const needsMatch =
              !place.isOpen || place.spotsAvailable === 0 || place.spotsAvailable < partySize

            return (
              <article
                key={place.id}
                className="glass-mirror-paper flex flex-col overflow-hidden rounded-3xl p-2.5"
              >
                <div className="relative h-48 overflow-hidden rounded-2xl">
                  <img
                    src={place.imageUrl}
                    alt={place.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                    <OperationalStatusBadge status={status} />
                    <button
                      type="button"
                      onClick={() => toggleFavorite(place.id)}
                      aria-label={
                        isFav ? `Quitar ${place.name} de favoritos` : `Guardar ${place.name} en favoritos`
                      }
                      className="glass-mirror-smoked flex h-8 w-8 items-center justify-center rounded-full text-[#FFFFFF]"
                    >
                      <Heart
                        className={`h-4 w-4 ${isFav ? 'fill-[#C8102E] text-[#C8102E]' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                  <div className="glass-mirror-smoked absolute bottom-2.5 left-2.5 rounded-lg px-2.5 py-1 text-[10px] font-bold text-[#FFFFFF]">
                    {place.isSponsored ? 'Patrocinado · ' : ''}
                    {place.primaryReason}
                  </div>
                </div>

                {/* Placa sólida interior para datos críticos (WCAG AA) */}
                <div className="glass-data-plate mt-2.5 flex flex-1 flex-col justify-between rounded-2xl p-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#191919]/70">
                        {place.communityName}
                        {userCoords
                          ? ` · a ${calculateDistanceKm(userCoords, place.coordinates)} km`
                          : ''}
                      </span>
                      <span className="inline-flex items-center gap-1 font-display font-bold text-[#191919]">
                        <Star className="h-3.5 w-3.5 fill-[#C8102E] text-[#C8102E]" aria-hidden="true" />
                        {place.rating} ({place.reviewCount})
                      </span>
                    </div>

                    <h3 className="font-display mt-1 text-lg font-bold text-[#191919]">
                      {place.name}
                    </h3>

                    <div className="mt-3 flex items-baseline justify-between rounded-xl bg-[#F7F5F0] px-3 py-2">
                      <div>
                        <span className="block text-[10px] font-bold uppercase text-[#191919]/65">
                          Cupos hoy
                        </span>
                        <span
                          className={`font-display tabular-nums text-2xl font-bold ${
                            !place.isOpen || place.spotsAvailable === 0
                              ? 'text-[#C8102E]'
                              : 'text-[#191919]'
                          }`}
                        >
                          {place.isOpen ? place.spotsAvailable : 0}
                          <span className="text-xs font-semibold text-[#191919]/60">
                            /{place.capacityTotal}
                          </span>
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] font-bold uppercase text-[#191919]/65">
                          Horario · Precio
                        </span>
                        <span className="font-display tabular-nums text-sm font-bold text-[#191919]">
                          {place.openTime}–{place.closeTime} · Bs {place.pricePerPersonBs}
                        </span>
                      </div>
                    </div>

                    <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#191919]/75">
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Última actualización:{' '}
                      <strong>{formatRelativeTime(place.lastUpdatedAt)}</strong>
                    </p>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenPlace(place.id, { date, partySize })}
                      className="vr-btn-secondary flex-1 rounded-xl py-2.5 text-xs"
                    >
                      Explorar
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPlace(place.id, { date, partySize })}
                      className={`flex-1 rounded-xl py-2.5 text-xs ${
                        needsMatch ? 'glass-mirror-red' : 'vr-btn-dark'
                      }`}
                    >
                      {needsMatch ? (
                        <span className="inline-flex items-center justify-center gap-1">
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          VelayMatch
                        </span>
                      ) : (
                        'Reservar'
                      )}
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </section>

        {filtered.length === 0 && (
          <div className="glass-mirror-paper rounded-3xl p-8 text-center">
            <Compass className="mx-auto h-8 w-8 text-[#C8102E]" aria-hidden="true" />
            <h3 className="font-display mt-2 text-xl font-bold text-[#191919]">
              Sin resultados con esos filtros
            </h3>
            <p className="mt-1 text-xs text-[#191919]/75">
              Amplía presupuesto o desactiva filtros activos para ver toda la ruta de San Lorenzo y Tomatitas.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
