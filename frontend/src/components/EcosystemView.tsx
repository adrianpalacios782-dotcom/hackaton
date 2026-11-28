import { useState } from 'react'
import {
  BarChart3,
  Briefcase,
  Check,
  Globe,
  Megaphone,
  QrCode,
  Shield,
  X,
} from 'lucide-react'
import { useAvailability } from '../state/availabilityStore'
import { ContributionStatusBadge } from './StatusBadge'

type EcoTab = 'admin' | 'impact' | 'business' | 'global'
type GlobalPreviewLang = 'es' | 'en' | 'pt' | 'fr' | 'de' | 'it'

const GLOBAL_LANG_CONTENT: Record<
  GlobalPreviewLang,
  {
    code: string
    label: string
    badge: string
    headline: string
    subtitle: string
    exploreCta: string
    aiCta: string
    isFuturePreview?: boolean
  }
> = {
  es: {
    code: 'ES',
    label: 'ES',
    badge: 'VelayGlobal · Acceso web inmediato sin descargar app',
    headline: 'Bienvenido a Bolivia. Más allá de lo conocido.',
    subtitle:
      'Landing internacional para códigos QR en aeropuertos, terminales, hoteles y agencias: experiencias rurales con disponibilidad actualizada.',
    exploreCta: 'Explorar ahora',
    aiCta: 'Preguntar a VelayAI',
  },
  en: {
    code: 'EN',
    label: 'EN',
    badge: 'VelayGlobal · Instant web access without downloading an app',
    headline: 'Welcome to Bolivia. Go beyond the known.',
    subtitle:
      'International QR landing for airports, bus terminals, hotels and travel agencies: rural experiences with live confirmed availability.',
    exploreCta: 'Explore Now',
    aiCta: 'Ask VelayAI Assistant',
  },
  pt: {
    code: 'PT',
    label: 'PT (Próx.)',
    badge: 'VelayGlobal · Vista prévia internacional (expansão futura)',
    headline: 'Bem-vindo à Bolívia. Vá além do conhecido.',
    subtitle:
      'Acesso imediato via QR em aeroportos, hotéis e agências: vinhedos familiares, adegas artesanais e gastronomia rural com vagas reais.',
    exploreCta: 'Explorar agora',
    aiCta: 'Falar com VelayAI',
    isFuturePreview: true,
  },
  fr: {
    code: 'FR',
    label: 'FR (Próx.)',
    badge: 'VelayGlobal · Aperçu international (expansion future)',
    headline: 'Bienvenue en Bolivie. Allez au-delà du connu.',
    subtitle:
      'Accès immédiat par QR dans les aéroports et hôtels : vignobles familiaux, caves artisanales et gastronomie rurale en temps réel.',
    exploreCta: 'Explorer maintenant',
    aiCta: 'Demander à VelayAI',
    isFuturePreview: true,
  },
  de: {
    code: 'DE',
    label: 'DE (Próx.)',
    badge: 'VelayGlobal · Internationale Vorschau (zukünftige Erweiterung)',
    headline: 'Willkommen in Bolivien. Entdecke jenseits des Bekannten.',
    subtitle:
      'Sofortiger QR-Zugang an Flughäfen und Hotels: Familienweingüter, handwerkliche Kellereien und ländliche Küche mit Live-Verfügbarkeit.',
    exploreCta: 'Jetzt entdecken',
    aiCta: 'VelayAI fragen',
    isFuturePreview: true,
  },
  it: {
    code: 'IT',
    label: 'IT (Próx.)',
    badge: 'VelayGlobal · Anteprima internazionale (espansione futura)',
    headline: 'Benvenuto in Bolivia. Vai oltre il conosciuto.',
    subtitle:
      'Accesso immediato tramite QR in aeroporti e hotel: vigneti familiari, cantine artigianali e cucina rurale con posti aggiornati.',
    exploreCta: 'Esplora ora',
    aiCta: 'Chiedi a VelayAI',
    isFuturePreview: true,
  },
}

interface EcosystemViewProps {
  onNavigateExplore: () => void
  onOpenAI: () => void
}

export function EcosystemView({
  onNavigateExplore,
  onOpenAI,
}: EcosystemViewProps) {
  const { places, bookings, contributions, moderateContribution, language, setLanguage } =
    useAvailability()
  const [tab, setTab] = useState<EcoTab>('admin')
  const [globalLang, setGlobalLang] = useState<GlobalPreviewLang>(language)

  const activeGlobalCopy = GLOBAL_LANG_CONTENT[globalLang]

  const handleSelectGlobalLang = (lang: GlobalPreviewLang) => {
    setGlobalLang(lang)
    if (lang === 'es' || lang === 'en') {
      setLanguage(lang)
    }
  }

  // Configurador comercial VelayBoost
  const [campaignPlaceId, setCampaignPlaceId] = useState(places[4]?.id ?? places[0].id)
  const [campaignRegion, setCampaignRegion] = useState('Bolivia · Nacional')
  const [campaignLang, setCampaignLang] = useState('Español + Inglés')
  const [campaignDays, setCampaignDays] = useState(14)

  const campaignPlace = places.find((p) => p.id === campaignPlaceId) ?? places[0]
  const emergingCount = places.filter((p) => p.isEmergingCommunity).length
  const recognizedCount = places.filter((p) => p.isRecognizedGateway).length
  const confirmedBookings = bookings.filter((b) => b.status === 'Confirmada').length
  const completedBookings = bookings.filter((b) => b.status === 'Completada').length

  return (
    <div className="topo-surface min-h-screen pb-24 pt-24 lg:pb-14">
      <div className="mx-auto max-w-[1440px] space-y-6 px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#C8102E]">
              Ecosistema VelayRust · Gobernanza, Negocio y Expansión
            </span>
            <h1 className="font-display mt-1 text-3xl font-bold text-[#191919]">
              Administración, VelayImpact, VelayBoost y VelayGlobal
            </h1>
          </div>

          <div className="glass-mirror-paper flex flex-wrap gap-1 rounded-2xl p-1.5">
            {(
              [
                { id: 'admin', label: 'Panel Admin', icon: Shield },
                { id: 'impact', label: 'VelayImpact', icon: BarChart3 },
                { id: 'business', label: 'VelayBoost & Planes', icon: Briefcase },
                { id: 'global', label: 'VelayGlobal & QR', icon: Globe },
              ] as const
            ).map((t) => {
              const Icon = t.icon
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold ${
                    tab === t.id
                      ? 'bg-[#C8102E] text-[#FFFFFF]'
                      : 'text-[#191919] hover:bg-[#EAE5DC]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* ============================================================
            TAB 1: PANEL ADMINISTRATIVO Y BANDEJA DE MODERACIÓN (Ap. 23)
           ============================================================ */}
        {tab === 'admin' && (
          <section className="space-y-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="glass-data-plate rounded-2xl p-4">
                <span className="text-[10px] font-bold uppercase text-[#191919]/65">
                  Establecimientos demo
                </span>
                <p className="font-display tabular-nums mt-1 text-3xl font-bold">
                  {places.length}
                </p>
              </div>
              <div className="glass-data-plate rounded-2xl p-4">
                <span className="text-[10px] font-bold uppercase text-[#191919]/65">
                  Aportes en revisión
                </span>
                <p className="font-display tabular-nums mt-1 text-3xl font-bold text-[#C8102E]">
                  {
                    contributions.filter(
                      (c) => c.status === 'Pendiente' || c.status === 'En revisión',
                    ).length
                  }
                </p>
              </div>
              <div className="glass-data-plate rounded-2xl p-4">
                <span className="text-[10px] font-bold uppercase text-[#191919]/65">
                  Reservas registradas
                </span>
                <p className="font-display tabular-nums mt-1 text-3xl font-bold">
                  {bookings.length}
                </p>
              </div>
              <div className="glass-data-plate rounded-2xl p-4">
                <span className="text-[10px] font-bold uppercase text-[#191919]/65">
                  Consentimiento y privacidad
                </span>
                <p className="font-display mt-1 text-base font-bold text-[#1E6B45]">
                  Activo · Supervisión humana
                </p>
              </div>
            </div>

            <div className="glass-mirror-paper rounded-3xl p-5">
              <h2 className="font-display text-xl font-bold text-[#191919]">
                Bandeja de moderación colaborativa (VelayDiscover)
              </h2>
              <p className="mt-1 text-xs text-[#191919]/75">
                Al validar un aporte, los VelayPoints se acreditan automáticamente en
                VelayPass y se registra la decisión en el pulso de actividad.
              </p>

              <div className="mt-4 space-y-3">
                {contributions.map((c) => (
                  <div
                    key={c.id}
                    className="glass-data-plate flex flex-col justify-between gap-4 rounded-2xl p-4 lg:flex-row lg:items-center"
                  >
                    <div className="flex gap-3">
                      <img
                        src={c.imageUrl}
                        alt={c.title}
                        className="h-20 w-24 shrink-0 rounded-xl object-cover"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-xs font-bold text-[#191919]">
                            {c.placeName} · {c.community}
                          </span>
                          <ContributionStatusBadge status={c.status} />
                        </div>
                        <h3 className="font-display mt-1 text-base font-bold text-[#191919]">
                          {c.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#191919]/75">
                          Autor: {c.author} · {c.aiModerationNote}
                        </p>
                      </div>
                    </div>

                    {c.status !== 'Validado' && c.status !== 'Rechazado' && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => moderateContribution(c.id, 'Validado')}
                          className="vr-btn-dark inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Validar (+{c.pointsReward} pts)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            moderateContribution(c.id, 'Requiere corrección')
                          }
                          className="vr-btn-secondary rounded-xl px-3 py-2 text-xs"
                        >
                          Pedir corrección
                        </button>
                        <button
                          type="button"
                          onClick={() => moderateContribution(c.id, 'Rechazado')}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#C8102E] px-3 py-2 text-xs font-bold text-[#C8102E]"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Rechazar
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            TAB 2: VELAYIMPACT (Ap. 24 — datos estrictamente marcados como demo)
           ============================================================ */}
        {tab === 'impact' && (
          <section className="space-y-5">
            <div className="rounded-2xl border border-[#191919]/15 bg-[#EAE5DC] px-4 py-3 text-xs text-[#191919]">
              <strong>Transparencia de métricas:</strong> Todos los contadores reflejan
              exclusivamente el estado en vivo de los <strong>datos demostrativos</strong> de
              esta sesión. No se inventan cifras económicas ni porcentajes de crecimiento.
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                { label: 'Comunidades en prototipo', val: '2 zonas (San Lorenzo / Tomatitas)' },
                { label: 'Anfitriones activos', val: `${places.filter((p) => p.isOpen).length}/${places.length}` },
                { label: 'Reservas confirmadas', val: `${confirmedBookings}` },
                { label: 'Visitas completadas (demo)', val: `${completedBookings}` },
                { label: 'Comunidades emergentes', val: `${emergingCount}` },
                { label: 'Destinos puerta de entrada', val: `${recognizedCount}` },
                { label: 'Aportes verificados', val: `${contributions.filter((c) => c.status === 'Validado').length}` },
                { label: 'Conflictos de sobrecupo', val: '0 (control centralizado)' },
              ].map((m) => (
                <div key={m.label} className="glass-data-plate rounded-2xl p-4">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#191919]/65">
                    {m.label}
                  </span>
                  <p className="font-display tabular-nums mt-1.5 text-2xl font-bold text-[#191919]">
                    {m.val}
                  </p>
                </div>
              ))}
            </div>

            {/* Comparativa territorial sin degradados */}
            <div className="glass-mirror-paper rounded-3xl p-5">
              <h2 className="font-display text-xl font-bold text-[#191919]">
                Distribución territorial en catálogo demo
              </h2>
              <div className="mt-4 space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-bold">
                    <span>Comunidades emergentes visibilizadas</span>
                    <span className="font-display tabular-nums">
                      {emergingCount} de {places.length}
                    </span>
                  </div>
                  <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-[#EAE5DC]">
                    <div
                      className="h-full bg-[#C8102E]"
                      style={{ width: `${Math.round((emergingCount / places.length) * 100)}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-bold">
                    <span>Destinos reconocidos (puertas de entrada)</span>
                    <span className="font-display tabular-nums">
                      {recognizedCount} de {places.length}
                    </span>
                  </div>
                  <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-[#EAE5DC]">
                    <div
                      className="h-full bg-[#191919]"
                      style={{
                        width: `${Math.round((recognizedCount / places.length) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            TAB 3: VELAYBOOST Y MODELO DE NEGOCIO (Ap. 22 — sin precios inventados)
           ============================================================ */}
        {tab === 'business' && (
          <section className="space-y-6">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {[
                {
                  name: 'Plan Esencial',
                  tag: 'Gratuito permanente',
                  highlight: false,
                  items: [
                    'Perfil turístico y mapa exacto',
                    'Gestión de disponibilidad, horarios y cupos (VelayHost / VelayVoice)',
                    'Recepción y confirmación de reservas',
                    'Reseñas, fotografías y ranking orgánico',
                  ],
                },
                {
                  name: 'Plan Impulso',
                  tag: 'De pago · Tarifa por validar',
                  highlight: true,
                  items: [
                    'Todo lo del Plan Esencial',
                    'Posicionamiento patrocinado identificado ("Patrocinado")',
                    'Campañas regionales segmentadas',
                    'Estadísticas comerciales de impresiones y solicitudes',
                  ],
                },
                {
                  name: 'Plan Global',
                  tag: 'De pago · Tarifa por validar',
                  highlight: false,
                  items: [
                    'Campañas internacionales multilingües',
                    'Presencia en puntos QR de aeropuertos y hoteles',
                    'Segmentación por perfil turístico',
                    'Reportes avanzados de conversión',
                  ],
                },
              ].map((plan) => (
                <article
                  key={plan.name}
                  className={`rounded-3xl p-6 ${
                    plan.highlight
                      ? 'glass-mirror-smoked text-[#FFFFFF]'
                      : 'glass-data-plate text-[#191919]'
                  }`}
                >
                  <span
                    className={`inline-block rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                      plan.highlight
                        ? 'bg-[#C8102E] text-[#FFFFFF]'
                        : 'bg-[#EAE5DC] text-[#191919]'
                    }`}
                  >
                    {plan.tag}
                  </span>
                  <h2 className="font-display mt-3 text-2xl font-bold">{plan.name}</h2>
                  <ul className="mt-4 space-y-2 text-xs">
                    {plan.items.map((it) => (
                      <li key={it} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C8102E]" aria-hidden="true" />
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>

            {/* Configurador y vista previa de anuncio VelayBoost */}
            <div className="glass-mirror-paper grid grid-cols-1 gap-5 rounded-3xl p-5 lg:grid-cols-12">
              <div className="glass-data-plate space-y-3 rounded-2xl p-5 lg:col-span-6">
                <h3 className="font-display flex items-center gap-2 text-lg font-bold text-[#191919]">
                  <Megaphone className="h-5 w-5 text-[#C8102E]" aria-hidden="true" />
                  Simulador de campaña VelayBoost
                </h3>
                <select
                  value={campaignPlaceId}
                  onChange={(e) => setCampaignPlaceId(e.target.value)}
                  className="w-full rounded-xl border border-[#191919]/20 bg-[#F7F5F0] px-3 py-2 text-xs font-bold"
                >
                  {places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.zone})
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={campaignRegion}
                    onChange={(e) => setCampaignRegion(e.target.value)}
                    className="rounded-xl border border-[#191919]/20 bg-[#F7F5F0] px-3 py-2 text-xs font-semibold"
                  >
                    <option>Bolivia · Nacional</option>
                    <option>Tarija · Regional</option>
                    <option>Internacional · Aeropuertos</option>
                  </select>
                  <select
                    value={campaignLang}
                    onChange={(e) => setCampaignLang(e.target.value)}
                    className="rounded-xl border border-[#191919]/20 bg-[#F7F5F0] px-3 py-2 text-xs font-semibold"
                  >
                    <option>Español + Inglés</option>
                    <option>Solo Español</option>
                    <option>Multilingüe (ES/EN/PT/FR)</option>
                  </select>
                </div>
                <label className="block text-xs font-bold">
                  Duración demostrativa: {campaignDays} días
                  <input
                    type="range"
                    min={7}
                    max={30}
                    value={campaignDays}
                    onChange={(e) => setCampaignDays(Number(e.target.value))}
                    className="mt-1 w-full accent-[#C8102E]"
                  />
                </label>
              </div>

              <div className="photo-lens-frame relative min-h-[240px] rounded-2xl lg:col-span-6">
                <img
                  src={campaignPlace.imageUrl}
                  alt={campaignPlace.name}
                  className="h-full w-full object-cover"
                />
                <div className="glass-mirror-smoked absolute inset-x-3 bottom-3 rounded-2xl p-4 text-[#FFFFFF]">
                  <span className="rounded-md bg-[#EAE5DC] px-2 py-0.5 text-[10px] font-bold uppercase text-[#191919]">
                    Vista previa · Patrocinado
                  </span>
                  <h4 className="font-display mt-1.5 text-lg font-bold">
                    {campaignPlace.name}
                  </h4>
                  <p className="text-xs text-[#F7F5F0]/85">
                    {campaignRegion} · {campaignLang} · {campaignDays} días · No altera
                    valoraciones orgánicas.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================
            TAB 4: VELAYGLOBAL & PUBLICIDAD INTERNACIONAL (Ap. 20 & 21)
           ============================================================ */}
        {tab === 'global' && (
          <section className="space-y-6">
            {/* Landing QR Aeropuerto / Hotel */}
            <div className="photo-lens-frame relative min-h-[380px] overflow-hidden rounded-3xl bg-[#191919]">
              <img
                src="/images/hero-tarija.jpg"
                alt="Welcome to Bolivia — VelayGlobal"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-[#191919]/48" aria-hidden="true" />
              <div className="relative z-10 flex flex-col justify-between gap-6 p-6 text-[#FFFFFF] sm:p-10">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="glass-mirror-smoked rounded-full px-3.5 py-1.5 text-xs font-bold">
                    {activeGlobalCopy.badge}
                  </span>
                  <div
                    role="group"
                    aria-label="Selector de idioma VelayGlobal"
                    className="glass-mirror-smoked flex flex-wrap gap-1 rounded-xl p-1 text-[11px] font-bold"
                  >
                    {(Object.keys(GLOBAL_LANG_CONTENT) as GlobalPreviewLang[]).map(
                      (langKey) => {
                        const item = GLOBAL_LANG_CONTENT[langKey]
                        const isSelected = globalLang === langKey
                        return (
                          <button
                            key={langKey}
                            type="button"
                            onClick={() => handleSelectGlobalLang(langKey)}
                            aria-pressed={isSelected}
                            className={`rounded-lg px-2.5 py-1 transition-colors ${
                              isSelected
                                ? 'bg-[#C8102E] text-[#FFFFFF]'
                                : 'text-[#F7F5F0]/80 hover:bg-[#FFFFFF]/15 hover:text-[#FFFFFF]'
                            }`}
                          >
                            {item.label}
                          </button>
                        )
                      },
                    )}
                  </div>
                </div>

                <div className="max-w-2xl">
                  <h2 className="font-display text-4xl font-bold sm:text-5xl">
                    {activeGlobalCopy.headline}
                  </h2>
                  <p className="mt-2 text-sm text-[#F7F5F0]/90">
                    {activeGlobalCopy.subtitle}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={onNavigateExplore}
                      className="glass-mirror-red rounded-xl px-5 py-3 text-xs"
                    >
                      {activeGlobalCopy.exploreCta}
                    </button>
                    <button
                      type="button"
                      onClick={onOpenAI}
                      className="glass-mirror-smoked rounded-xl px-5 py-3 text-xs font-bold text-[#FFFFFF]"
                    >
                      {activeGlobalCopy.aiCta}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Piezas publicitarias internacionales 16:9 y 9:16 con espacio reservado para QR real */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="photo-lens-frame relative aspect-video rounded-3xl bg-[#191919] lg:col-span-8">
                <img
                  src="/images/bodega-artesanal.jpg"
                  alt="Pieza publicitaria 16:9 VelayRust"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-[#191919]/40" aria-hidden="true" />
                <div className="absolute inset-0 flex items-end justify-between p-6 text-[#FFFFFF]">
                  <div>
                    <span className="rounded-md bg-[#C8102E] px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-widest">
                      Formato 16:9 · Pantalla Aeropuerto
                    </span>
                    <h3 className="font-display mt-2 text-3xl font-bold sm:text-4xl">
                      Beyond the known.
                    </h3>
                    <p className="text-sm text-[#F7F5F0]">Discover authentic Bolivia</p>
                  </div>
                  <div className="glass-mirror-light flex h-24 w-24 flex-col items-center justify-center rounded-2xl p-2 text-center text-[#191919]">
                    <QrCode className="h-9 w-9" aria-hidden="true" />
                    <span className="mt-1 text-[9px] font-bold uppercase leading-tight">
                      Espacio reservado QR funcional
                    </span>
                  </div>
                </div>
              </div>

              <div className="photo-lens-frame relative min-h-[340px] rounded-3xl bg-[#191919] lg:col-span-4">
                <img
                  src="/images/comunidad-emergente.jpg"
                  alt="Pieza vertical 9:16 VelayRust"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-[#191919]/42" aria-hidden="true" />
                <div className="absolute inset-0 flex flex-col justify-between p-5 text-[#FFFFFF]">
                  <span className="self-start rounded-md bg-[#C8102E] px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-widest">
                    Vertical 9:16 · Totem / Reels
                  </span>
                  <div>
                    <h3 className="font-display text-3xl font-bold">Beyond the known.</h3>
                    <p className="mt-1 text-xs text-[#F7F5F0]">Discover authentic Bolivia</p>
                    <div className="glass-mirror-light mt-3 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[10px] font-bold text-[#191919]">
                      <QrCode className="h-5 w-5" aria-hidden="true" />
                      Espacio reservado para QR oficial
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
