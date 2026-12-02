import type { CSSProperties } from 'react';
import { UserRound } from 'lucide-react';
import type { EstadoReservaDTO } from '../api/reservas.dto';
import { ESTADOS_RESERVA_LABELS } from '../lib/reservaFechas';

interface AgendaBloqueCitaProps {
  readonly id: number;
  readonly estado: EstadoReservaDTO;
  readonly seleccionada: boolean;
  readonly esCorta: boolean;
  readonly clienteNombre: string;
  readonly servicioNombre: string;
  readonly horaInicio: string;
  readonly horaFin?: string | null;
  readonly style: CSSProperties;
  readonly onSeleccionar: (id: number) => void;
}

export default function AgendaBloqueCita({
  id,
  estado,
  seleccionada,
  esCorta,
  clienteNombre,
  servicioNombre,
  horaInicio,
  horaFin,
  style,
  onSeleccionar,
}: Readonly<AgendaBloqueCitaProps>) {
  const ini = horaInicio.slice(0, 5);
  const fin = horaFin ? horaFin.slice(0, 5) : '—';

  return (
    <button
      type="button"
      onClick={() => onSeleccionar(id)}
      className={`agenda-grid__block agenda-grid__block--${estado.toLowerCase()} ${seleccionada ? 'is-selected' : ''} ${esCorta ? 'is-compact' : ''}`}
      style={style}
      aria-pressed={seleccionada}
      title={`${clienteNombre} · ${servicioNombre} (${ini} - ${horaFin ? fin : ''})`}
    >
      <div className="agenda-grid__block-header">
        <span className="agenda-grid__block-client text-truncate">
          <UserRound size={11} className="me-1 flex-shrink-0" aria-hidden="true" />
          {clienteNombre}
        </span>
        <span className="agenda-grid__block-badge">{ESTADOS_RESERVA_LABELS[estado]}</span>
      </div>
      <div className="agenda-grid__block-service text-truncate">{servicioNombre}</div>
      {!esCorta && (
        <div className="agenda-grid__block-time">
          {ini} – {fin}
        </div>
      )}
    </button>
  );
}
