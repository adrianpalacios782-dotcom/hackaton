import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Mic,
  MicOff,
  Plus,
  Radio,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { useAvailability } from '../state/availabilityStore'
import type {
  Place,
  VelayVoiceExtraction,
  VelayVoiceReviewDraft,
} from '../types/velay'
import {
  parseVelayVoiceTranscript,
  VELAY_VOICE_PRESETS,
} from '../utils/velayVoiceParser'

interface VelayVoiceModuleProps {
  place: Place
  onPreviewAsTourist: () => void
}

interface SpeechRecognitionResultItem {
  isFinal?: boolean
  0: { transcript: string }
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultItem>
}

interface SpeechRecognitionErrorEventLike {
  error?: string
}

interface SpeechRecognitionInstance {
  lang: string
  interimResults: boolean
  continuous: boolean
  onstart?: (() => void) | null
  onspeechstart?: (() => void) | null
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort?: () => void
}

const STEPS = [
  { num: 1, title: 'Entrada original' },
  { num: 2, title: 'Datos extraídos / ambiguos' },
  { num: 3, title: 'Revisión humana' },
  { num: 4, title: 'Confirmación' },
  { num: 5, title: 'Publicado (VelayPulse)' },
] as const

export function VelayVoiceModule({
  place,
  onPreviewAsTourist,
}: VelayVoiceModuleProps) {
  const { publishVoiceUpdate, networkMode } = useAvailability()

  const [transcript, setTranscript] = useState(VELAY_VOICE_PRESETS[0].transcript)
  const [extraction, setExtraction] = useState<VelayVoiceExtraction | null>(null)
  const [draft, setDraft] = useState<VelayVoiceReviewDraft | null>(null)
  const [newDish, setNewDish] = useState('')
  const [publishedAt, setPublishedAt] = useState<string | null>(null)
  const [isListening, setIsListening] = useState(false)
  const [isEditingStep3, setIsEditingStep3] = useState(true)
  const [highlightStep3, setHighlightStep3] = useState(false)
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null)
  const [voiceWarning, setVoiceWarning] = useState<string | null>(null)

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null)
  const capturedSpeechRef = useRef<string>('')
  const step3Ref = useRef<HTMLDivElement | null>(null)
  const spotsInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      recognitionRef.current = null
    }
  }, [])

  useEffect(() => {
    setExtraction(null)
    setDraft(null)
    setPublishedAt(null)
  }, [place.id])

  const activeStep = publishedAt ? 5 : extraction && draft ? 4 : 1

  const handleAnalyze = (textOverride?: string) => {
    const input = (textOverride ?? transcript).trim()
    if (!input) return
    const result = parseVelayVoiceTranscript(input, place)
    setExtraction(result)
    setPublishedAt(null)
    setIsEditingStep3(true)
    setDraft({
      targetDateLabel: result.targetDateLabel.value,
      isOpen: result.isOpen.value,
      spotsAvailable:
        result.spotsAvailable.value !== null
          ? result.spotsAvailable.value
          : result.isOpen.value
            ? place.spotsAvailable
            : 0,
      openTime: result.openTime.value ?? place.openTime,
      closeTime: result.closeTime.value ?? place.closeTime,
      dailyMenu:
        result.dailyMenu.value.length > 0
          ? result.dailyMenu.value
          : [...place.dailyMenu],
      scheduleNote: `${result.targetDateLabel.value}: ${result.openTime.value ?? place.openTime}–${result.closeTime.value ?? place.closeTime}`,
    })
  }

  const handleToggleMicrophone = () => {
    setVoiceWarning(null)

    // Si ya está grabando, detener limpiamente
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop()
      setVoiceStatus('Procesando lo dictado...')
      return
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setVoiceWarning(
        'El micrófono requiere contexto seguro (abre la app en http://localhost:5173 o HTTPS, no por IP local HTTP).',
      )
      return
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance
    }
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!SpeechRec) {
      setVoiceWarning(
        'Este navegador no soporta reconocimiento de voz nativo (usa Google Chrome o Microsoft Edge, o escribe/usa los ejemplos guiados debajo).',
      )
      return
    }

    try {
      const rec = new SpeechRec()
      rec.lang = 'es-ES'
      rec.interimResults = true
      rec.continuous = true
      capturedSpeechRef.current = ''
      recognitionRef.current = rec
      setVoiceStatus('Iniciando micrófono...')

      rec.onstart = () => {
        setIsListening(true)
        setVoiceStatus('Micrófono activo · Habla ahora y vuelve a tocar la esfera para terminar.')
      }

      rec.onspeechstart = () => {
        setVoiceStatus('Voz detectada · Transcribiendo en tiempo real...')
      }

      rec.onresult = (event) => {
        const parts: string[] = []
        for (let i = 0; i < event.results.length; i += 1) {
          const chunk = event.results[i]?.[0]?.transcript?.trim()
          if (chunk) parts.push(chunk)
        }
        const combined = parts.join(' ').trim()
        if (combined) {
          capturedSpeechRef.current = combined
          setTranscript(combined)
          setVoiceStatus('Transcribiendo tu voz en tiempo real...')
        }
      }

      rec.onerror = (event) => {
        const code = event?.error ?? 'unknown'
        if (code === 'aborted') return
        setIsListening(false)
        setVoiceStatus(null)
        recognitionRef.current = null

        const messages: Record<string, string> = {
          'not-allowed':
            'Permiso de micrófono bloqueado. Haz clic en el icono de candado/micrófono de la barra de direcciones y permite el acceso.',
          'service-not-allowed':
            'El navegador bloqueó el servicio de voz. Verifica permisos de micrófono en Windows y el navegador.',
          network:
            'El motor de voz del navegador devolvió error de red (común en Brave o sin internet). Prueba en Google Chrome/Edge con conexión o edita el texto debajo.',
          'no-speech':
            'No se detectó voz en el micrófono. Verifica que el micrófono correcto esté seleccionado en Windows y vuelve a tocar el botón.',
          'audio-capture':
            'No se encontró ningún micrófono activo conectado al equipo.',
        }
        setVoiceWarning(
          messages[code] ??
            `Error de micrófono (${code}). Puedes escribir el mensaje o usar un ejemplo guiado.`,
        )
      }

      rec.onend = () => {
        setIsListening(false)
        recognitionRef.current = null
        const finalSpoken = capturedSpeechRef.current.trim()
        if (finalSpoken) {
          setVoiceStatus('Voz capturada e interpretada. Revisa los datos antes de confirmar.')
          handleAnalyze(finalSpoken)
        } else {
          setVoiceStatus(null)
        }
      }

      rec.start()
    } catch {
      setIsListening(false)
      setVoiceStatus(null)
      recognitionRef.current = null
      setVoiceWarning(
        'No fue posible iniciar la grabación. Verifica permisos de micrófono o usa el cuadro de texto.',
      )
    }
  }

  const handleAddDish = () => {
    const clean = newDish.trim()
    if (!clean || !draft) return
    if (!draft.dailyMenu.includes(clean)) {
      setDraft({ ...draft, dailyMenu: [...draft.dailyMenu, clean] })
    }
    setNewDish('')
  }

  const handleRemoveDish = (dish: string) => {
    if (!draft) return
    setDraft({ ...draft, dailyMenu: draft.dailyMenu.filter((d) => d !== dish) })
  }

  const handleConfirmPublish = () => {
    if (!draft) return
    publishVoiceUpdate(place.id, draft)
    setPublishedAt(
      new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit' }),
    )
  }

  const handleResetVoice = () => {
    recognitionRef.current?.stop()
    recognitionRef.current = null
    setIsListening(false)
    setVoiceStatus(null)
    setVoiceWarning(null)
    setExtraction(null)
    setDraft(null)
    setPublishedAt(null)
  }

  const handleFocusStep3 = () => {
    setIsEditingStep3(true)
    setHighlightStep3(true)
    setTimeout(() => {
      step3Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      spotsInputRef.current?.focus()
    }, 50)
    setTimeout(() => setHighlightStep3(false), 1800)
  }

  return (
    <section
      aria-label="VelayVoice asistente de voz y texto"
      className="glass-mirror-paper rounded-3xl p-4 sm:p-5"
    >
      {/* Cabecera oscura óptica con esfera de cristal y ondas sonoras */}
      <div className="glass-mirror-smoked rounded-2xl p-5 text-[#FFFFFF]">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            {/* Micrófono protagonista sobre esfera óptica de cristal con reflejo rojo */}
            <button
              type="button"
              onClick={handleToggleMicrophone}
              aria-pressed={isListening}
              aria-label={
                isListening
                  ? 'Detener grabación de micrófono'
                  : 'Cuéntanos cómo atenderás hoy — activar micrófono'
              }
              className={`optical-orb flex h-20 w-20 shrink-0 items-center justify-center transition-transform hover:scale-105 ${
                isListening ? 'ring-4 ring-[#C8102E]' : ''
              }`}
            >
              {isListening ? (
                <MicOff className="relative z-10 h-8 w-8 text-[#C8102E]" aria-hidden="true" />
              ) : (
                <Mic className="relative z-10 h-8 w-8 text-[#FFFFFF]" aria-hidden="true" />
              )}
            </button>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#C8102E] px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[#FFFFFF]">
                  {isListening ? 'VelayVoice · Grabando' : 'VelayVoice'}
                </span>
                <span className="rounded-md bg-[#FFFFFF]/15 px-2 py-0.5 text-[10px] font-semibold text-[#F7F5F0]">
                  Simulación demostrativa · Confirmación humana obligatoria
                </span>
              </div>
              <h2 className="font-display mt-1.5 text-xl font-bold sm:text-2xl">
                «Cuéntanos cómo atenderás hoy»
              </h2>
              <p className="mt-0.5 text-xs text-[#F7F5F0]/85">
                {voiceStatus
                  ? voiceStatus
                  : 'Toca la esfera del micrófono para hablar (Chrome/Edge) o escribe tu horario, cupos y platos del día.'}
              </p>
              {voiceWarning && (
                <p
                  role="alert"
                  className="mt-2 rounded-xl border border-[#C8102E] bg-[#191919] px-3 py-2 text-xs font-semibold text-[#FFFFFF]"
                >
                  {voiceWarning}
                </p>
              )}
            </div>
          </div>

          {/* Ondas sonoras ópticas */}
          <div className="flex h-10 items-center gap-1.5 self-end sm:self-center" aria-hidden="true">
            {[0, 120, 240, 360, 180, 90, 280].map((delay, idx) => (
              <span
                key={idx}
                className="vr-sound-bar w-1 rounded-full bg-[#C8102E]"
                style={{
                  height: `${18 + ((idx * 7) % 20)}px`,
                  animationDelay: `${delay}ms`,
                  animationPlayState: isListening || extraction ? 'running' : 'paused',
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Barra visible de los 5 pasos obligatorios */}
      <ol
        aria-label="5 pasos de VelayVoice"
        className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5"
      >
        {STEPS.map((step) => {
          const done =
            (step.num <= 3 && extraction !== null) ||
            (step.num <= 5 && publishedAt !== null)
          const current = activeStep === step.num
          return (
            <li
              key={step.num}
              className={`rounded-xl border px-3 py-2 text-xs ${
                publishedAt && step.num === 5
                  ? 'border-[#1E6B45] bg-[#1E6B45] text-[#FFFFFF]'
                  : current
                    ? 'border-[#C8102E] bg-[#FFFFFF] text-[#191919]'
                    : done
                      ? 'border-[#191919]/25 bg-[#EAE5DC] text-[#191919]'
                      : 'border-[#191919]/12 bg-[#FFFFFF]/70 text-[#191919]/60'
              }`}
            >
              <span className="font-display block text-[10px] font-bold uppercase">
                Paso {step.num}
              </span>
              <span className="font-semibold leading-tight">{step.title}</span>
            </li>
          )
        })}
      </ol>

      {/* PASO 1: Entrada original */}
      <div className="glass-data-plate mt-4 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#191919]">
            1) Entrada original (audio transcrito o texto)
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {VELAY_VOICE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setTranscript(preset.transcript)
                  handleAnalyze(preset.transcript)
                }}
                className="rounded-lg border border-[#191919]/20 bg-[#F7F5F0] px-2.5 py-1 text-[11px] font-bold text-[#191919] hover:border-[#C8102E] hover:text-[#C8102E]"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <label htmlFor="vv-textarea" className="sr-only">
          Mensaje del anfitrión
        </label>
        <textarea
          id="vv-textarea"
          rows={3}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          className="mt-3 w-full rounded-xl border border-[#191919]/20 bg-[#F7F5F0] p-3 text-sm font-medium text-[#191919] focus:border-[#C8102E] focus:bg-[#FFFFFF] focus:outline-none"
        />

        {voiceWarning && (
          <p className="mt-2 text-xs font-semibold text-[#C8102E]">{voiceWarning}</p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#191919]/75">
            Establecimiento destino: <strong>{place.name}</strong>
          </span>
          <button
            type="button"
            onClick={() => handleAnalyze()}
            className="glass-mirror-red inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Interpretar mensaje (sin publicar)
          </button>
        </div>
      </div>

      {/* PASOS 2, 3, 4 y 5 */}
      {extraction && draft && (
        <div className="mt-4 space-y-4">
          {/* PASO 2: Datos extraídos / ambiguos */}
          <div className="glass-data-plate rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#191919]">
                2) Datos extraídos y datos ambiguos detectados
              </h3>
              <span className="rounded-full bg-[#EAE5DC] px-2.5 py-0.5 text-[11px] font-bold text-[#191919]">
                Evaluación local: {extraction.confidenceLabel}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-[#191919]/12 bg-[#F7F5F0] p-3">
                <span className="text-[10px] font-bold uppercase text-[#191919]/70">
                  Fecha
                </span>
                <p className="font-display mt-0.5 text-base font-bold text-[#191919]">
                  {extraction.targetDateLabel.value}
                </p>
                <span className="text-[11px] text-[#191919]/70">
                  {extraction.targetDateLabel.rawMatch
                    ? `“${extraction.targetDateLabel.rawMatch}”`
                    : 'Asumido'}
                </span>
              </div>

              <div
                className={`rounded-xl border p-3 ${
                  extraction.spotsAvailable.ambiguous
                    ? 'border-[#A85B00] bg-[#F7F5F0]'
                    : 'border-[#191919]/12 bg-[#F7F5F0]'
                }`}
              >
                <span className="text-[10px] font-bold uppercase text-[#191919]/70">
                  Capacidad / cupos
                </span>
                <p className="font-display tabular-nums mt-0.5 text-base font-bold text-[#191919]">
                  {extraction.spotsAvailable.value !== null
                    ? `${extraction.spotsAvailable.value} personas`
                    : 'Sin especificar'}
                </p>
                <span className="text-[11px] text-[#191919]/70">
                  {extraction.spotsAvailable.rawMatch ?? 'Completar en paso 3'}
                </span>
              </div>

              <div
                className={`rounded-xl border p-3 ${
                  extraction.closeTime.ambiguous
                    ? 'border-[#A85B00] bg-[#F7F5F0]'
                    : 'border-[#191919]/12 bg-[#F7F5F0]'
                }`}
              >
                <span className="text-[10px] font-bold uppercase text-[#191919]/70">
                  Horario
                </span>
                <p className="font-display tabular-nums mt-0.5 text-base font-bold text-[#191919]">
                  {extraction.isOpen.value
                    ? `${extraction.openTime.value ?? '—'} – ${extraction.closeTime.value ?? '—'}`
                    : 'CERRADO'}
                </p>
                <span className="text-[11px] text-[#A85B00]">
                  {extraction.closeTime.ambiguous ? 'AM/PM ambiguo' : 'Detectado'}
                </span>
              </div>

              <div className="rounded-xl border border-[#191919]/12 bg-[#F7F5F0] p-3">
                <span className="text-[10px] font-bold uppercase text-[#191919]/70">
                  Menú detectado
                </span>
                <p className="font-display mt-0.5 text-base font-bold text-[#191919]">
                  {extraction.dailyMenu.value.length} platos
                </p>
                <span className="block truncate text-[11px] text-[#191919]/70">
                  {extraction.dailyMenu.rawMatch ?? 'Sin platos nuevos'}
                </span>
              </div>
            </div>

            {extraction.ambiguities.length > 0 && (
              <div className="mt-3 rounded-xl border border-[#A85B00] bg-[#F7F5F0] p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#A85B00]">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Aclaración solicitada por ambigüedad / dato incompleto:
                </p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-[#191919]">
                  {extraction.ambiguities.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* PASO 3: Revisión humana */}
          {isEditingStep3 && (
            <div
              ref={step3Ref}
              className={`glass-data-plate rounded-2xl p-4 transition-all ${
                highlightStep3 ? 'ring-2 ring-[#C8102E]' : ''
              }`}
            >
              <h3 className="font-display flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#191919]">
                <ShieldCheck className="h-4 w-4 text-[#C8102E]" aria-hidden="true" />
                3) Revisión humana — corrige cualquier campo antes de confirmar
              </h3>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <span className="mb-1 block text-xs font-bold text-[#191919]">
                    Estado
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, isOpen: true })}
                      className={`rounded-xl py-2 text-xs font-bold ${
                        draft.isOpen
                          ? 'bg-[#191919] text-[#FFFFFF]'
                          : 'border border-[#191919]/20 bg-[#F7F5F0]'
                      }`}
                    >
                      ABIERTO
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, isOpen: false, spotsAvailable: 0 })
                      }
                      className={`rounded-xl py-2 text-xs font-bold ${
                        !draft.isOpen
                          ? 'bg-[#C8102E] text-[#FFFFFF]'
                          : 'border border-[#191919]/20 bg-[#F7F5F0]'
                      }`}
                    >
                      CERRADO
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="vv-cap" className="mb-1 block text-xs font-bold">
                    Cupos disponibles
                  </label>
                  <input
                    ref={spotsInputRef}
                    id="vv-cap"
                    type="number"
                    min={0}
                    max={100}
                    disabled={!draft.isOpen}
                    value={draft.spotsAvailable}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        spotsAvailable: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="font-display tabular-nums w-full rounded-xl border border-[#191919]/20 bg-[#F7F5F0] px-3 py-2 text-sm font-bold"
                  />
                </div>

                <div>
                  <label htmlFor="vv-open" className="mb-1 block text-xs font-bold">
                    Apertura
                  </label>
                  <input
                    id="vv-open"
                    type="time"
                    disabled={!draft.isOpen}
                    value={draft.openTime}
                    onChange={(e) => setDraft({ ...draft, openTime: e.target.value })}
                    className="w-full rounded-xl border border-[#191919]/20 bg-[#F7F5F0] px-3 py-2 text-sm font-semibold"
                  />
                </div>

                <div>
                  <label htmlFor="vv-close" className="mb-1 block text-xs font-bold">
                    Cierre
                  </label>
                  <input
                    id="vv-close"
                    type="time"
                    disabled={!draft.isOpen}
                    value={draft.closeTime}
                    onChange={(e) => setDraft({ ...draft, closeTime: e.target.value })}
                    className="w-full rounded-xl border border-[#191919]/20 bg-[#F7F5F0] px-3 py-2 text-sm font-semibold"
                  />
                </div>
              </div>

              <div className="mt-3">
                <span className="mb-1.5 block text-xs font-bold text-[#191919]">
                  Menú del día
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {draft.dailyMenu.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#EAE5DC] px-2.5 py-1 text-xs font-bold text-[#191919]"
                    >
                      {d}
                      <button
                        type="button"
                        onClick={() => handleRemoveDish(d)}
                        aria-label={`Quitar ${d}`}
                      >
                        <X className="h-3.5 w-3.5 hover:text-[#C8102E]" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newDish}
                    onChange={(e) => setNewDish(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddDish()
                      }
                    }}
                    placeholder="Añadir plato..."
                    className="flex-1 rounded-xl border border-[#191919]/20 bg-[#F7F5F0] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddDish}
                    className="vr-btn-secondary inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Añadir
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* PASO 4: Confirmación (Antes -> Después) */}
          <div className="glass-data-plate rounded-2xl border-2 border-[#191919] p-4">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#191919]">
              4) Confirmación explícita (Antes → Después)
            </h3>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl bg-[#EAE5DC] p-3 text-xs">
                <span className="font-bold uppercase text-[#191919]/70">Estado actual</span>
                <p className="mt-1 font-bold text-[#191919]">
                  {place.isOpen ? 'ABIERTO' : 'CERRADO'} ·{' '}
                  {place.isOpen ? place.spotsAvailable : 0}/{place.capacityTotal} cupos ·{' '}
                  {place.openTime}–{place.closeTime}
                </p>
                <p className="mt-0.5 text-[#191919]/75">{place.dailyMenu.join(', ')}</p>
              </div>
              <div className="rounded-xl border border-[#C8102E] bg-[#F7F5F0] p-3 text-xs">
                <span className="font-bold uppercase text-[#C8102E]">
                  Nuevo estado ({draft.targetDateLabel})
                </span>
                <p className="mt-1 font-bold text-[#191919]">
                  {draft.isOpen ? 'ABIERTO' : 'CERRADO'} · {draft.spotsAvailable} cupos ·{' '}
                  {draft.openTime}–{draft.closeTime}
                </p>
                <p className="mt-0.5 text-[#191919]/75">{draft.dailyMenu.join(', ')}</p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleConfirmPublish}
                className="glass-mirror-red inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs sm:text-sm"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Confirmar y publicar
              </button>
              <button
                type="button"
                onClick={handleFocusStep3}
                className="vr-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-3 text-xs"
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                Corregir información
              </button>
              <button
                type="button"
                onClick={handleResetVoice}
                className="vr-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-3 text-xs"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Volver a grabar
              </button>
            </div>
          </div>

          {/* PASO 5: Publicado en VelayPulse */}
          {publishedAt && (
            <div
              role="status"
              className="glass-mirror-smoked rounded-2xl p-4 text-[#FFFFFF]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Radio className="h-5 w-5 text-[#C8102E]" aria-hidden="true" />
                  <h3 className="font-display text-base font-bold">
                    5) {networkMode === 'offline' ? 'Guardado pendiente de sincronización' : 'Publicado en VelayPulse'} · {publishedAt}
                  </h3>
                </div>
                <span className="rounded-full bg-[#1E6B45] px-2.5 py-0.5 text-[11px] font-bold">
                  {networkMode === 'offline' ? 'Cola offline' : 'Sincronizado'}
                </span>
              </div>
              <p className="mt-2 text-xs text-[#F7F5F0]/85">
                {networkMode === 'offline'
                  ? 'Sin conexión: el cambio quedó guardado localmente y NO se mostrará como publicado hasta confirmar conexión.'
                  : `La ficha pública de ${place.name} ya refleja ${draft.isOpen ? `${draft.spotsAvailable} cupos` : 'CERRADO'}, horario ${draft.openTime}–${draft.closeTime} y menú actualizado.`}
              </p>
              <button
                type="button"
                onClick={onPreviewAsTourist}
                className="mt-3 rounded-xl bg-[#FFFFFF] px-4 py-2 text-xs font-bold text-[#191919] hover:bg-[#EAE5DC]"
              >
                Ver cambio en Vista Turista →
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
