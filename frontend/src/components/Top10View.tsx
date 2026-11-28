import { useMemo, useState } from 'react'
import { ArrowRight, Flame, Sparkles, Star, Trophy } from 'lucide-react'
import {
  deriveOperationalStatus,
  useAvailability,
} from '../state/availabilityStore'
import { OperationalStatusBadge } from './StatusBadge'

interface Top10ViewProps {
  onOpenPlace: (placeId: string) => void
}

const RANKING_TABS = [
  { id: 'bolivia', label: 'Top 10 Bolivia (Tarija)' },
  { id: 'disponible', label: 'Disponible hoy' },
  { id: 'gastro', label: 'Gastronómico' },
  { id: 'vino', label: 'Viñedos y bodegas' },
  { id: 'emergentes', label: 'Comunidades emergentes' },
  { id: 'descubrimientos', label: 'Descubrimientos de la semana' },
] as const

type RankingTabId = (typeof RANKING_TABS)[number]['id']

export function Top10View({ onOpenPlace }: Top10ViewProps) {
  const { places, language } = useAvailability()
  const en = language === 'en'
  const [tab, setTab] = useState<RankingTabId>('bolivia')

  const ranked = useMemo(() => {
    let list = [...places]
    if (tab === 'disponible') list = list.filter((p) => p.isOpen && p.spotsAvailable > 0)
    if (tab === 'gastro')
      list = list.filter((p) => p.category === 'Comedor rural' || p.category === 'Quinta')
    if (tab === 'vino')
      list = list.filter(
        (p) => p.category === 'Viñedo familiar' || p.category === 'Bodega artesanal',
      )
    if (tab === 'emergentes') list = list.filter((p) => p.isEmergingCommunity)
    if (tab === 'descubrimientos') list = list.filter((p) => p.isRecentDiscovery)

    // Ranking orgánico: satisfacción + vigencia + disponibilidad (sin penalizar emprendimientos nuevos por pocas reseñas)
    return list
      .sort((a, b) => {
        const scoreA = a.rating * 20 + (a.isOpen ? 10 : 0) + (a.needsUpdate ? -15 : 8)
        const scoreB = b.rating * 20 + (b.isOpen ? 10 : 0) + (b.needsUpdate ? -15 : 8)
        return scoreB - scoreA
      })
      .slice(0, 10)
  }, [places, tab])

  const sponsored = places.find((p) => p.isSponsored)
  const emergingFree = places.filter((p) => p.isEmergingCommunity && !p.isSponsored).slice(0, 2)

  return (
    <div className="min-h-screen bg-[#191919] pb-24 pt-24 text-[#FFFFFF] lg:pb-16">
      <div className="mx-auto max-w-[1440px] space-y-8 px-4 sm:px-6">
        {/* Cabecera editorial */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#C8102E]">
              <Trophy className="h-4 w-4" aria-hidden="true" />
              {en
                ? 'Organic Ranking · No Paid Positions'
                : 'Ranking orgánico · Sin venta de posiciones'}
            </span>
            <h1 className="font-display mt-2 text-4xl font-bold sm:text-5xl">
              {en
                ? 'Top 10 — Experiences you cannot miss'
                : 'Top 10 — Experiencias que no puedes perderte'}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#F7F5F0]/80">
              Si existen menos de diez resultados válidos con datos vigentes, mostramos
              únicamente los disponibles. Los nuevos emprendimientos no son penalizados por
              tener menos reseñas.
            </p>
          </div>
          <span className="glass-mirror-smoked rounded-full px-4 py-2 text-xs font-bold">
            {ranked.length} experiencias válidas (Demo)
          </span>
        </div>

        {/* Controles segmentados en cristal */}
        <div className="glass-mirror-smoked flex flex-wrap gap-1.5 rounded-2xl p-2">
          {RANKING_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                tab === t.id
                  ? 'bg-[#C8102E] text-[#FFFFFF]'
                  : 'text-[#F7F5F0]/85 hover:bg-[#FFFFFF]/12'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Podio especial primeros 3 puestos con números gigantes */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {ranked.slice(0, 3).map((place, idx) => (
            <article
              key={place.id}
              className={`photo-lens-frame relative min-h-[380px] rounded-3xl ${
                idx === 0 ? 'lg:col-span-6' : 'lg:col-span-3'
              }`}
            >
              <img
                src={place.imageUrl}
                alt={place.name}
                className="h-full w-full object-cover"
              />
              <span
                aria-hidden="true"
                className="font-display pointer-events-none absolute left-4 top-2 text-8xl font-bold leading-none text-[#FFFFFF]/90"
                style={{ textShadow: '0 8px 28px rgba(25,25,25,0.75)' }}
              >
                0{idx + 1}
              </span>
              <div className="absolute right-4 top-4">
                <OperationalStatusBadge status={deriveOperationalStatus(place)} />
              </div>

              <div className="glass-mirror-smoked absolute inset-x-3 bottom-3 rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#EAE5DC]">{place.communityName}</span>
                  <span className="inline-flex items-center gap-1 font-display font-bold">
                    <Star className="h-3.5 w-3.5 fill-[#C8102E] text-[#C8102E]" aria-hidden="true" />
                    {place.rating} ({place.reviewCount})
                  </span>
                </div>
                <h2 className="font-display mt-1 text-xl font-bold text-[#FFFFFF]">
                  {place.name}
                </h2>
                <p className="mt-1 text-xs text-[#F7F5F0]/80">
                  {place.primaryReason} · Bs {place.pricePerPersonBs}/pers. ·{' '}
                  {place.isOpen ? `${place.spotsAvailable} cupos` : 'Cerrado'}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenPlace(place.id)}
                  className="glass-mirror-red mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs"
                >
                  Explorar experiencia
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Resto del ranking (posiciones 04+) */}
        {ranked.length > 3 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {ranked.slice(3).map((place, idx) => (
              <article
                key={place.id}
                className="glass-mirror-smoked flex items-center gap-4 rounded-2xl p-4"
              >
                <span className="font-display tabular-nums text-4xl font-bold text-[#C8102E]">
                  0{idx + 4}
                </span>
                <img
                  src={place.imageUrl}
                  alt={place.name}
                  className="h-20 w-24 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display truncate text-base font-bold">
                      {place.name}
                    </h3>
                    <OperationalStatusBadge status={deriveOperationalStatus(place)} />
                  </div>
                  <p className="mt-1 text-xs text-[#F7F5F0]/80">
                    {place.communityName} · {place.primaryReason} · Bs {place.pricePerPersonBs}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenPlace(place.id)}
                    className="mt-2 text-xs font-bold text-[#F7F5F0] underline hover:text-[#C8102E]"
                  >
                    Ver disponibilidad y cupos →
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Separación explícita: VelayBoost Patrocinado + Sección gratuita emergente */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {sponsored && (
            <section className="glass-mirror-smoked rounded-3xl p-5">
              <span className="rounded-md bg-[#EAE5DC] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#191919]">
                Patrocinado · VelayBoost
              </span>
              <h2 className="font-display mt-3 text-2xl font-bold">
                {sponsored.name}
              </h2>
              <p className="mt-1 text-xs text-[#F7F5F0]/80">
                Espacio promocional claramente separado del ranking orgánico. Cumple
                disponibilidad real confirmada ({sponsored.spotsAvailable} cupos hoy).
              </p>
              <button
                type="button"
                onClick={() => onOpenPlace(sponsored.id)}
                className="glass-mirror-red mt-4 rounded-xl px-4 py-2.5 text-xs"
              >
                Abrir perfil patrocinado
              </button>
            </section>
          )}

          <section className="rounded-3xl border border-[#FFFFFF]/20 bg-[#F7F5F0] p-5 text-[#191919]">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#C8102E]">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              Espacio gratuito · Equidad territorial
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold">
              No necesitas ser famoso para ser descubierto
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {emergingFree.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenPlace(p.id)}
                  className="glass-data-plate flex items-center gap-3 rounded-2xl p-3 text-left hover:border-[#C8102E]"
                >
                  <Sparkles className="h-4 w-4 shrink-0 text-[#C8102E]" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-display truncate text-sm font-bold">{p.name}</p>
                    <p className="text-[11px] text-[#191919]/75">
                      {p.communityName} · {p.spotsAvailable} cupos
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
