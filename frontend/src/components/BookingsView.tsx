import { Award, CalendarCheck, Clock, MessageCircle, Trash2 } from 'lucide-react'
import { useAvailability } from '../state/availabilityStore'
import {
  buildTouristWhatsAppUrl,
  formatRelativeTime,
} from '../utils/velayVoiceParser'
import { BookingStatusBadge } from './StatusBadge'

interface BookingsViewProps {
  onOpenPlace: (placeId: string) => void
  onGoToHost: (placeId: string) => void
  onGoToDiscover: () => void
}

export function BookingsView({
  onOpenPlace,
  onGoToHost,
  onGoToDiscover,
}: BookingsViewProps) {
  const { places, bookings, cancelBooking, completeBooking, language } = useAvailability()
  const en = language === 'en'

  const upcoming = bookings.filter(
    (b) => b.status === 'Pendiente' || b.status === 'Confirmada',
  )
  const history = bookings.filter(
    (b) => b.status !== 'Pendiente' && b.status !== 'Confirmada',
  )

  return (
    <div className="topo-surface min-h-screen pb-24 pt-24 lg:pb-12">
      <div className="mx-auto max-w-[1440px] space-y-6 px-4 sm:px-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#C8102E]">
            {en
              ? 'Booking Management · Spot Holding & Release'
              : 'Gestión de reservas · Retención y liberación de cupos'}
          </span>
          <h1 className="font-display mt-1 text-3xl font-bold text-[#191919]">
            {en ? 'My Bookings & Upcoming Visits' : 'Mis reservas y próximas visitas'}
          </h1>
          <p className="mt-1 text-sm text-[#191919]/75">
            {en
              ? 'Requests remain in Pending status (with temporary spot hold) until confirmed by the rural host in VelayHost.'
              : 'Las solicitudes permanecen en Pendiente (con retención temporal de cupos) hasta confirmación del anfitrión en VelayHost.'}
          </p>
        </div>

        {/* Próximas visitas */}
        <section className="glass-mirror-paper rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2 pb-4">
            <h2 className="font-display flex items-center gap-2 text-xl font-bold text-[#191919]">
              <CalendarCheck className="h-5 w-5 text-[#C8102E]" aria-hidden="true" />
              Solicitudes activas y confirmadas ({upcoming.length})
            </h2>
          </div>

          {upcoming.length === 0 ? (
            <div className="glass-data-plate rounded-2xl p-6 text-center text-sm text-[#191919]/75">
              No tienes solicitudes activas en este momento.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {upcoming.map((bk) => {
                const place = places.find((p) => p.id === bk.placeId)
                return (
                  <article
                    key={bk.id}
                    className="glass-data-plate flex flex-col justify-between gap-3 rounded-2xl p-4"
                  >
                    <div className="flex gap-3">
                      {place && (
                        <img
                          src={place.imageUrl}
                          alt={place.name}
                          className="h-20 w-20 shrink-0 rounded-xl object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-display text-xs font-bold uppercase text-[#191919]">
                            {bk.code} · {bk.zone}
                          </span>
                          <BookingStatusBadge status={bk.status} />
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenPlace(bk.placeId)}
                          className="font-display mt-1 block truncate text-left text-base font-bold text-[#191919] hover:text-[#C8102E]"
                        >
                          {bk.placeName}
                        </button>
                        <p className="mt-0.5 text-xs text-[#191919]/80">
                          {bk.touristName} ·{' '}
                          <strong className="font-display tabular-nums">
                            {bk.partySize} personas
                          </strong>{' '}
                          · {bk.date} {bk.timeSlot}
                        </p>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-[#191919]/65">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          Canal: {bk.channel} · Actualizado {formatRelativeTime(bk.updatedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#191919]/10 pt-3">
                      <div className="flex flex-wrap gap-2">
                        {place && (
                          <a
                            href={buildTouristWhatsAppUrl(place, bk)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="vr-btn-secondary inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            WhatsApp
                          </a>
                        )}
                        {bk.status === 'Pendiente' && (
                          <button
                            type="button"
                            onClick={() => onGoToHost(bk.placeId)}
                            className="vr-btn-dark rounded-xl px-3 py-1.5 text-xs"
                          >
                            Responder en VelayHost
                          </button>
                        )}
                        {bk.status === 'Confirmada' && (
                          <button
                            type="button"
                            onClick={() => completeBooking(bk.id)}
                            className="glass-mirror-red inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs"
                          >
                            <Award className="h-3.5 w-3.5" aria-hidden="true" />
                            Completar visita (+VelayPoints)
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => cancelBooking(bk.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-[#C8102E]/40 px-3 py-1.5 text-xs font-bold text-[#C8102E] hover:bg-[#C8102E] hover:text-[#FFFFFF]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancelar y liberar
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        {/* Historial */}
        <section className="glass-mirror-paper rounded-3xl p-5">
          <h2 className="font-display text-lg font-bold text-[#191919]">
            Historial de visitas ({history.length})
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {history.map((bk) => (
              <div
                key={bk.id}
                className="glass-data-plate flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-xs font-bold text-[#191919]">
                      {bk.code} · {bk.placeName}
                    </span>
                    <BookingStatusBadge status={bk.status} />
                  </div>
                  <p className="mt-1 text-xs text-[#191919]/75">
                    {bk.touristName} · {bk.partySize} personas · {bk.date} {bk.timeSlot}
                  </p>
                </div>
                {bk.status === 'Completada' && (
                  <button
                    type="button"
                    onClick={onGoToDiscover}
                    className="vr-btn-secondary rounded-xl px-3 py-1.5 text-xs"
                  >
                    Dejar foto y reseña (+pts)
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
