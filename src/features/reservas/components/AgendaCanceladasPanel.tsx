import type { ReactNode } from 'react';
import { Ban } from 'lucide-react';

export interface ItemCanceladoAgenda {
  readonly id: number;
  readonly etiquetaHora: string;
  readonly tituloCliente: string;
  readonly subtitulo: ReactNode;
}

interface AgendaCanceladasPanelProps {
  readonly titulo: string;
  readonly mensajeVacio: string;
  readonly items: readonly ItemCanceladoAgenda[];
  readonly reservaSeleccionadaId: number | null;
  readonly onSeleccionarReserva: (id: number) => void;
}

export default function AgendaCanceladasPanel({
  titulo,
  mensajeVacio,
  items,
  reservaSeleccionadaId,
  onSeleccionarReserva,
}: Readonly<AgendaCanceladasPanelProps>) {
  const count = items.length;

  return (
    <section className="agenda-grid__cancelled-panel" aria-label={titulo}>
      <div className="agenda-grid__cancelled-header">
        <span className="agenda-grid__cancelled-title">
          <Ban size={15} aria-hidden="true" />
          <span>
            {titulo} ({count})
          </span>
        </span>
      </div>

      {count === 0 ? (
        <p className="agenda-grid__cancelled-empty mb-0">{mensajeVacio}</p>
      ) : (
        <div className="agenda-grid__cancelled-list">
          {items.map((item) => {
            const esSeleccionada = reservaSeleccionadaId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSeleccionarReserva(item.id)}
                className={`agenda-grid__cancelled-card ${esSeleccionada ? 'is-selected' : ''}`}
                aria-pressed={esSeleccionada}
              >
                <div className="agenda-grid__cancelled-time">{item.etiquetaHora}</div>
                <div className="agenda-grid__cancelled-main">
                  <strong className="text-truncate">{item.tituloCliente}</strong>
                  <span className="agenda-grid__cancelled-meta text-truncate">{item.subtitulo}</span>
                </div>
                <span className="agenda-grid__cancelled-badge">Cancelada</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
