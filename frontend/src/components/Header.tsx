import { useState } from 'react'
import {
  Award,
  CalendarCheck,
  Compass,
  Globe,
  MapPin,
  Menu,
  RotateCcw,
  Shield,
  Store,
  Trophy,
  User,
  X,
} from 'lucide-react'
import { useAvailability } from '../state/availabilityStore'
import type { RouteId } from '../types/velay'

interface HeaderProps {
  activeRoute: RouteId
  onNavigate: (route: RouteId) => void
  onResetDemo: () => void
  overHero?: boolean
}

export function Header({
  activeRoute,
  onNavigate,
  onResetDemo,
  overHero = false,
}: HeaderProps) {
  const { bookings, language, setLanguage } = useAvailability()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const pendingCount = bookings.filter((b) => b.status === 'Pendiente').length
  const en = language === 'en'

  const navItems: Array<{ id: RouteId; label: string }> = [
    { id: 'explore', label: en ? 'Explore' : 'Explorar' },
    { id: 'top10', label: 'Top 10' },
    { id: 'discover', label: en ? 'Communities' : 'Comunidades' },
    { id: 'bookings', label: en ? 'My Bookings' : 'Mis reservas' },
    { id: 'pass', label: 'VelayPass' },
    { id: 'ecosystem', label: en ? 'Admin & Global' : 'Ecosistema' },
  ]

  const go = (route: RouteId) => {
    setMobileMenuOpen(false)
    onNavigate(route)
  }

  return (
    <>
      {/* Navegación superior suspendida Mirror Glass (Escritorio 1440px + móvil 390px) */}
      <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6">
        <div
          className={`mx-auto flex max-w-[1440px] items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 sm:px-5 ${
            overHero ? 'glass-mirror-smoked text-[#FFFFFF]' : 'glass-mirror-paper text-[#191919]'
          }`}
        >
          {/* Marca VelayRust */}
          <button
            type="button"
            onClick={() => go('home')}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#FFFFFF]/40 bg-[#191919] font-display text-base font-bold text-[#FFFFFF]">
              V<span className="text-[#C8102E]">.</span>
            </span>
            <div>
              <span className="font-display block text-base font-bold leading-none sm:text-lg">
                VelayRust
              </span>
              <span
                className={`block text-[10px] font-semibold uppercase tracking-[0.14em] ${
                  overHero ? 'text-[#F7F5F0]/80' : 'text-[#191919]/65'
                }`}
              >
                {en ? 'Beyond the known' : 'Más allá de lo conocido'}
              </span>
            </div>
          </button>

          {/* Enlaces principales escritorio */}
          <nav
            aria-label="Navegación principal VelayRust"
            className="hidden items-center gap-1 lg:flex"
          >
            {navItems.map((item) => {
              const isActive = activeRoute === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className={`rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#C8102E] text-[#FFFFFF]'
                      : overHero
                        ? 'text-[#FFFFFF]/90 hover:bg-[#FFFFFF]/15'
                        : 'text-[#191919] hover:bg-[#EAE5DC]'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </nav>

          {/* Controles derechos: Idioma + Reset + CTA Soy anfitrión + Menú móvil */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setLanguage(language === 'es' ? 'en' : 'es')}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold ${
                overHero
                  ? 'border-[#FFFFFF]/35 bg-[#FFFFFF]/12 text-[#FFFFFF] hover:bg-[#FFFFFF]/22'
                  : 'border-[#191919]/20 bg-[#FFFFFF] text-[#191919] hover:bg-[#EAE5DC]'
              }`}
              title="Cambiar idioma ES / EN"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              {language.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={onResetDemo}
              aria-label="Reiniciar datos demo"
              title="Reiniciar datos demostrativos"
              className={`hidden h-9 w-9 items-center justify-center rounded-xl border lg:inline-flex ${
                overHero
                  ? 'border-[#FFFFFF]/30 bg-[#FFFFFF]/12 text-[#FFFFFF] hover:bg-[#FFFFFF]/20'
                  : 'border-[#191919]/20 bg-[#FFFFFF] text-[#191919] hover:bg-[#EAE5DC]'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => go('host')}
              className={`glass-mirror-red inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs ${
                activeRoute === 'host' ? 'ring-2 ring-[#FFFFFF]' : ''
              }`}
            >
              <Store className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{en ? 'Host Panel' : 'Soy anfitrión'}</span>
              <span className="sm:hidden">Host</span>
              {pendingCount > 0 && (
                <span className="font-display tabular-nums inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FFFFFF] px-1 text-[10px] font-bold text-[#C8102E]">
                  {pendingCount}
                </span>
              )}
            </button>

            {/* Botón de menú móvil para Comunidades, Ecosistema (Admin/Impact/Global) y Reiniciar */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Más secciones en móvil"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border lg:hidden ${
                overHero
                  ? 'border-[#FFFFFF]/35 bg-[#FFFFFF]/12 text-[#FFFFFF]'
                  : 'border-[#191919]/20 bg-[#FFFFFF] text-[#191919]'
              }`}
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Menú desplegable Mirror Glass para móvil (390px) */}
        {mobileMenuOpen && (
          <div className="glass-mirror-smoked mx-auto mt-2 max-w-md rounded-2xl p-3 text-[#FFFFFF] lg:hidden">
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => go('discover')}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold ${
                  activeRoute === 'discover' ? 'bg-[#C8102E]' : 'bg-[#FFFFFF]/10 hover:bg-[#FFFFFF]/18'
                }`}
              >
                <Award className="h-4 w-4" aria-hidden="true" />
                {en ? 'Communities · VelayDiscover' : 'Comunidades · VelayDiscover'}
              </button>
              <button
                type="button"
                onClick={() => go('ecosystem')}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-bold ${
                  activeRoute === 'ecosystem' ? 'bg-[#C8102E]' : 'bg-[#FFFFFF]/10 hover:bg-[#FFFFFF]/18'
                }`}
              >
                <Shield className="h-4 w-4" aria-hidden="true" />
                {en
                  ? 'Admin · VelayImpact · VelayBoost · VelayGlobal'
                  : 'Ecosistema · Admin · Impacto · Global'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false)
                  onResetDemo()
                }}
                className="flex items-center gap-2.5 rounded-xl bg-[#FFFFFF]/10 px-3.5 py-2.5 text-left text-xs font-bold hover:bg-[#FFFFFF]/18"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {en ? 'Reset demo data' : 'Reiniciar datos demo'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Navegación inferior flotante Mirror Glass para móvil (390px) */}
      <nav
        aria-label="Navegación móvil VelayRust"
        className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 lg:hidden"
      >
        <div className="glass-mirror-smoked mx-auto grid max-w-md grid-cols-5 items-center rounded-2xl px-1.5 py-1.5 text-[#FFFFFF]">
          {(
            [
              { id: 'home', label: en ? 'Explore' : 'Explorar', icon: Compass },
              { id: 'explore', label: en ? 'Map' : 'Mapa', icon: MapPin },
              { id: 'top10', label: 'Top 10', icon: Trophy },
              { id: 'bookings', label: en ? 'Bookings' : 'Reservas', icon: CalendarCheck },
              { id: 'pass', label: en ? 'Profile' : 'Perfil', icon: User },
            ] as const
          ).map((item) => {
            const Icon = item.icon
            const active = activeRoute === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#C8102E] text-[#FFFFFF]'
                    : 'text-[#F7F5F0]/85 hover:bg-[#FFFFFF]/10'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </>
  )
}
