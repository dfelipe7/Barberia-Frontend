import React from 'react';
import { Check, Moon, Sun, Sunset } from 'lucide-react';
import type { FranjaHorario, JornadaHorario } from '../lib/jornadasHorario';
import '../pages/ReservaClientePage.css';

const CONFIG_JORNADAS: Record<JornadaHorario, {
  readonly titulo: string;
  readonly rango: string;
  readonly icono: React.ReactNode;
  readonly iconoPestana: React.ReactNode;
  readonly iconoClase: string;
  readonly mensajeVacio: string;
}> = {
  manana: {
    titulo: 'Mañana',
    rango: '09:00 – 12:00',
    icono: <Sun size={17} />,
    iconoPestana: <Sun size={16} aria-hidden="true" />,
    iconoClase: 'booking-daypart-icon--morning',
    mensajeVacio: 'No hay horarios disponibles en la mañana para este día.',
  },
  tarde: {
    titulo: 'Tarde',
    rango: '12:00 – 17:00',
    icono: <Sunset size={17} />,
    iconoPestana: <Sunset size={16} aria-hidden="true" />,
    iconoClase: 'booking-daypart-icon--afternoon',
    mensajeVacio: 'No hay horarios disponibles en la tarde para este día.',
  },
  noche: {
    titulo: 'Noche',
    rango: '17:00 – 20:00',
    icono: <Moon size={17} />,
    iconoPestana: <Moon size={16} aria-hidden="true" />,
    iconoClase: 'booking-daypart-icon--night',
    mensajeVacio: 'No hay horarios disponibles en la noche para este día.',
  },
};

interface SelectorJornadasHorariosProps {
  readonly horariosManana: readonly FranjaHorario[];
  readonly horariosTarde: readonly FranjaHorario[];
  readonly horariosNoche: readonly FranjaHorario[];
  readonly jornadaSeleccionada: JornadaHorario;
  readonly onCambiarJornada: (jornada: JornadaHorario) => void;
  readonly horaSeleccionada: string | null;
  readonly onSeleccionarHora: (hora: string) => void;
}

export function SelectorJornadasHorarios({
  horariosManana,
  horariosTarde,
  horariosNoche,
  jornadaSeleccionada,
  onCambiarJornada,
  horaSeleccionada,
  onSeleccionarHora,
}: Readonly<SelectorJornadasHorariosProps>) {
  const mapaHorarios: Record<JornadaHorario, readonly FranjaHorario[]> = {
    manana: horariosManana,
    tarde: horariosTarde,
    noche: horariosNoche,
  };
  const jornadasDisponibles = (['manana', 'tarde', 'noche'] as const).filter(
    (jornada) => mapaHorarios[jornada].length > 0,
  );
  const jornadaActiva: JornadaHorario =
    mapaHorarios[jornadaSeleccionada].length > 0
      ? jornadaSeleccionada
      : (jornadasDisponibles[0] ?? jornadaSeleccionada);
  const configActiva = CONFIG_JORNADAS[jornadaActiva];
  const horariosActivos = mapaHorarios[jornadaActiva];

  return (
    <>
      {jornadasDisponibles.length > 0 && (
        <div className="booking-daypart-tabs" role="tablist" aria-label="Turnos disponibles">
          {jornadasDisponibles.map((jornada) => {
            const activa = jornadaActiva === jornada;
            const config = CONFIG_JORNADAS[jornada];
            return (
              <button
                key={jornada}
                type="button"
                role="tab"
                aria-selected={activa}
                className={`booking-daypart-tab ${activa ? 'is-active' : ''}`}
                onClick={() => onCambiarJornada(jornada)}
              >
                {config.iconoPestana}
                <span>{config.titulo}</span>
                <span className="booking-daypart-tab-badge">{mapaHorarios[jornada].length}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="booking-daypart-card card-surface p-3 rounded-3" role="tabpanel">
        <div className="booking-daypart-header d-flex align-items-center justify-content-between mb-3">
          <div className="d-flex align-items-center gap-2">
            <span className={`booking-daypart-icon ${configActiva.iconoClase}`}>
              {configActiva.icono}
            </span>
            <div>
              <strong className="booking-daypart-title">{configActiva.titulo}</strong>
              <span className="booking-daypart-range small text-surface-muted ms-2">{configActiva.rango}</span>
            </div>
          </div>
          <span className="badge rounded-pill bg-body-tertiary text-surface-muted border">
            {horariosActivos.length} {horariosActivos.length === 1 ? 'hora disponible' : 'horas disponibles'}
          </span>
        </div>
        {horariosActivos.length > 0 ? (
          <div className="booking-slots-grid">
            {horariosActivos.map((slot) => {
              const activo = slot.startTime === horaSeleccionada;
              return (
                <button
                  key={slot.startTime}
                  type="button"
                  className={`booking-slot-pill ${activo ? 'booking-slot-pill--active' : ''}`}
                  aria-pressed={activo}
                  onClick={() => onSeleccionarHora(slot.startTime)}
                >
                  <span className="booking-slot-range">
                    <span className="booking-slot-time">{slot.startTime}</span>
                    <span className="booking-slot-end">a {slot.endTime}</span>
                  </span>
                  {activo && <Check size={13} className="booking-slot-check" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-4 text-surface-muted">
            <p className="mb-0 small">{configActiva.mensajeVacio}</p>
          </div>
        )}
      </div>
    </>
  );
}
