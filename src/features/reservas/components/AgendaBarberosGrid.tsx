import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  UserRound,
} from 'lucide-react';
import apiClient from '../../../shared/lib/http/axios';
import type { BarberoCatalogo } from '../../barberos/types/barberos.types';
import type {
  DisponibilidadReservaDTO,
  EstadoReservaDTO,
  ReservaAdministrativaDTO,
} from '../api/reservas.dto';
import { UserAvatar } from '../../../shared/ui/atoms/UserAvatar';
import { ESTADOS_RESERVA_LABELS, fechaLegible, hoyISO } from '../lib/reservaFechas';

interface AgendaBarberosGridProps {
  readonly fechaSeleccionada: string;
  readonly onCambiarFecha: (nuevaFecha: string) => void;
  readonly barberos: readonly BarberoCatalogo[];
  readonly reservas: readonly ReservaAdministrativaDTO[];
  readonly reservaSeleccionadaId: number | null;
  readonly onSeleccionarReserva: (id: number) => void;
  readonly mostrarCanceladas: boolean;
  readonly onToggleMostrarCanceladas: () => void;
}

const HORA_INICIO_DEFAULT = 9;
const HORA_FIN_DEFAULT = 20;
const PX_POR_MINUTO = 1.25; // 75px por hora

function aMinutos(hhmm: string): number {
  const [h, m] = hhmm.slice(0, 5).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function sumarDiasISO(fechaISO: string, delta: number): string {
  const [anio, mes, dia] = fechaISO.split('-').map(Number);
  const d = new Date(anio, mes - 1, dia, 12);
  d.setDate(d.getDate() + delta);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function AgendaBarberosGrid({
  fechaSeleccionada,
  onCambiarFecha,
  barberos,
  reservas,
  reservaSeleccionadaId,
  onSeleccionarReserva,
  mostrarCanceladas,
  onToggleMostrarCanceladas,
}: AgendaBarberosGridProps) {
  const hoy = useMemo(() => hoyISO(), []);

  const reservasDelDia = useMemo(() => {
    return reservas.filter((r) => {
      if (r.fecha !== fechaSeleccionada) return false;
      if (!mostrarCanceladas && r.estado === 'CANCELLED') return false;
      return true;
    });
  }, [reservas, fechaSeleccionada, mostrarCanceladas]);

  const canceladasOcultasCount = useMemo(() => {
    if (mostrarCanceladas) return 0;
    return reservas.filter((r) => r.fecha === fechaSeleccionada && r.estado === 'CANCELLED').length;
  }, [reservas, fechaSeleccionada, mostrarCanceladas]);

  const { horaInicio, horaFin, horas } = useMemo(() => {
    let minH = HORA_INICIO_DEFAULT;
    let maxH = HORA_FIN_DEFAULT;

    for (const r of reservasDelDia) {
      const iniH = Math.floor(aMinutos(r.hora) / 60);
      const finMin = r.horaFin ? aMinutos(r.horaFin) : aMinutos(r.hora) + (r.servicio.duracionMinutos || 45);
      const finH = Math.ceil(finMin / 60);
      if (iniH < minH) minH = Math.max(0, iniH);
      if (finH > maxH) maxH = Math.min(24, finH);
    }

    const listaHoras: number[] = [];
    for (let h = minH; h < maxH; h++) {
      listaHoras.push(h);
    }
    return { horaInicio: minH, horaFin: maxH, horas: listaHoras };
  }, [reservasDelDia]);

  // Asegurar que si hay una reserva de un barbero que no vino en catálogo, igual tenga columna
  const columnasBarberos = useMemo(() => {
    const mapa = new Map<number, { id: number; nombre: string; apellido: string; fotoUrl?: string | null }>();
    for (const b of barberos) {
      mapa.set(b.id, { id: b.id, nombre: b.nombre, apellido: b.apellido, fotoUrl: b.fotoUrl });
    }
    for (const r of reservasDelDia) {
      if (!mapa.has(r.barbero.id)) {
        mapa.set(r.barbero.id, {
          id: r.barbero.id,
          nombre: r.barbero.nombre,
          apellido: r.barbero.apellido,
          fotoUrl: null,
        });
      }
    }
    return Array.from(mapa.values());
  }, [barberos, reservasDelDia]);

  const reservasPorBarbero = useMemo(() => {
    const mapa = new Map<number, ReservaAdministrativaDTO[]>();
    for (const r of reservasDelDia) {
      const lista = mapa.get(r.barbero.id);
      if (lista) {
        lista.push(r);
      } else {
        mapa.set(r.barbero.id, [r]);
      }
    }
    return mapa;
  }, [reservasDelDia]);

  // Consultar disponibilidad real del día para distinguir si un barbero descansa o tiene franjas libres
  const consultasDisponibilidad = useQueries({
    queries: columnasBarberos.map((barbero) => ({
      queryKey: ['agenda-disponibilidad-barbero', barbero.id, fechaSeleccionada],
      queryFn: async (): Promise<DisponibilidadReservaDTO> => {
        const res = await apiClient.get<DisponibilidadReservaDTO>(
          `/usuarios/barberos/${barbero.id}/disponibilidad`,
          { params: { fecha: fechaSeleccionada } },
        );
        return res.data;
      },
      staleTime: 30_000,
      retry: false,
    })),
  });

  const disponibilidadPorBarbero = useMemo(() => {
    const mapa = new Map<
      number,
      { cargado: boolean; horasLibres: Set<number>; totalSlots: number }
    >();

    columnasBarberos.forEach((barbero, idx) => {
      const query = consultasDisponibilidad[idx];
      if (!query?.isSuccess) {
        mapa.set(barbero.id, { cargado: false, horasLibres: new Set(), totalSlots: 0 });
        return;
      }
      const slots = query.data?.slots ?? [];
      const horasLibres = new Set<number>();
      for (const slot of slots) {
        const hIni = Math.floor(aMinutos(slot.startTime) / 60);
        horasLibres.add(hIni);
      }
      mapa.set(barbero.id, {
        cargado: true,
        horasLibres,
        totalSlots: slots.length,
      });
    });

    return mapa;
  }, [columnasBarberos, consultasDisponibilidad]);

  const alturaTotalPx = (horaFin - horaInicio) * 60 * PX_POR_MINUTO;

  const estadoClase = (estado: EstadoReservaDTO) => `agenda-grid__block--${estado.toLowerCase()}`;

  let textoBotonCanceladas = 'Ver canceladas';
  if (mostrarCanceladas) {
    textoBotonCanceladas = 'Ocultar canceladas';
  } else if (canceladasOcultasCount > 0) {
    textoBotonCanceladas = `Ver canceladas (${canceladasOcultasCount})`;
  }

  return (
    <div className="agenda-grid">
      <div className="agenda-grid__toolbar">
        <div className="agenda-grid__date-nav">
          <button
            type="button"
            className="agenda-grid__nav-btn"
            onClick={() => onCambiarFecha(sumarDiasISO(fechaSeleccionada, -1))}
            aria-label="Día anterior"
            title="Día anterior"
          >
            <ChevronLeft size={18} strokeWidth={2.2} />
          </button>

          <button
            type="button"
            className={`btn btn-sm ${fechaSeleccionada === hoy ? 'btn-primary' : 'btn-outline-secondary'}`}
            onClick={() => onCambiarFecha(hoy)}
          >
            Hoy
          </button>

          <button
            type="button"
            className="agenda-grid__nav-btn"
            onClick={() => onCambiarFecha(sumarDiasISO(fechaSeleccionada, 1))}
            aria-label="Día siguiente"
            title="Día siguiente"
          >
            <ChevronRight size={18} strokeWidth={2.2} />
          </button>

          <div className="agenda-grid__date-label">
            <CalendarDays size={16} className="text-primary flex-shrink-0" aria-hidden="true" />
            <span>{fechaLegible(fechaSeleccionada)}</span>
            <span className="agenda-grid__count-pill">
              {reservasDelDia.length} {reservasDelDia.length === 1 ? 'cita' : 'citas'}
            </span>
          </div>
        </div>

        <button
          type="button"
          className={`btn btn-sm ${mostrarCanceladas ? 'btn-outline-danger' : 'btn-outline-secondary'} d-inline-flex align-items-center gap-1`}
          onClick={onToggleMostrarCanceladas}
          title={mostrarCanceladas ? 'Ocultar citas canceladas' : 'Mostrar citas canceladas'}
        >
          {mostrarCanceladas ? <EyeOff size={14} /> : <Eye size={14} />}
          <span>{textoBotonCanceladas}</span>
        </button>
      </div>

      {columnasBarberos.length === 0 ? (
        <div className="text-center py-5 text-surface-muted">
          No hay barberos registrados para mostrar en la agenda.
        </div>
      ) : (
        <div className="agenda-grid__scroll-wrap">
          <div
            className="agenda-grid__canvas"
            style={{
              gridTemplateColumns: `68px repeat(${columnasBarberos.length}, minmax(175px, 1fr))`,
            }}
          >
            {/* Cabecera fija: Reloj + Columnas de Barberos */}
            <div className="agenda-grid__corner" aria-hidden="true">
              <Clock size={18} />
            </div>

            {columnasBarberos.map((barbero) => {
              const citasBarbero = reservasPorBarbero.get(barbero.id) ?? [];
              const disp = disponibilidadPorBarbero.get(barbero.id);
              const sinHorarioHoy = Boolean(
                disp?.cargado && disp.totalSlots === 0 && citasBarbero.length === 0,
              );
              return (
                <div
                  key={barbero.id}
                  className={`agenda-grid__barber-header ${sinHorarioHoy ? 'agenda-grid__barber-header--off' : ''}`}
                >
                  <UserAvatar
                    nombre={barbero.nombre}
                    apellido={barbero.apellido}
                    fotoUrl={barbero.fotoUrl}
                    size={38}
                  />
                  <div className="agenda-grid__barber-meta">
                    <strong className="text-truncate" title={`${barbero.nombre} ${barbero.apellido}`}>
                      {barbero.nombre} {barbero.apellido}
                    </strong>
                    {sinHorarioHoy ? (
                      <span className="agenda-grid__off-badge">No labora hoy</span>
                    ) : (
                      <span>
                        {citasBarbero.length} {citasBarbero.length === 1 ? 'cita' : 'citas'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Columna de Horas (Eje Y) */}
            <div className="agenda-grid__time-col" style={{ height: `${alturaTotalPx}px` }}>
              {horas.map((h) => (
                <div
                  key={h}
                  className="agenda-grid__time-slot"
                  style={{ height: `${60 * PX_POR_MINUTO}px` }}
                >
                  <span>{String(h).padStart(2, '0')}:00</span>
                </div>
              ))}
            </div>

            {/* Columnas de Citas por Barbero */}
            {columnasBarberos.map((barbero) => {
              const citasBarbero = reservasPorBarbero.get(barbero.id) ?? [];
              const disp = disponibilidadPorBarbero.get(barbero.id);
              const sinHorarioHoy = Boolean(
                disp?.cargado && disp.totalSlots === 0 && citasBarbero.length === 0,
              );
              return (
                <div
                  key={barbero.id}
                  className={`agenda-grid__barber-col ${sinHorarioHoy ? 'agenda-grid__barber-col--off' : ''}`}
                  style={{ height: `${alturaTotalPx}px` }}
                >
                  {/* Líneas guía de fondo por cada hora */}
                  {horas.map((h) => {
                    const tieneCitaEnHora = citasBarbero.some((r) => {
                      const iniH = Math.floor(aMinutos(r.hora) / 60);
                      const finMin = r.horaFin
                        ? aMinutos(r.horaFin)
                        : aMinutos(r.hora) + (r.servicio.duracionMinutos || 45);
                      return h >= iniH && h < Math.ceil(finMin / 60);
                    });
                    const fueraDeHorario = Boolean(
                      disp?.cargado &&
                        !sinHorarioHoy &&
                        !tieneCitaEnHora &&
                        !disp.horasLibres.has(h),
                    );
                    return (
                      <div
                        key={h}
                        className={`agenda-grid__hour-line ${fueraDeHorario ? 'agenda-grid__hour-line--off' : ''}`}
                        style={{ height: `${60 * PX_POR_MINUTO}px` }}
                        title={fueraDeHorario ? 'Fuera del horario laboral' : undefined}
                      />
                    );
                  })}

                  {sinHorarioHoy && (
                    <div className="agenda-grid__off-banner">
                      <span>Sin horario este día</span>
                    </div>
                  )}

                  {/* Bloques de citas */}
                  {citasBarbero.map((reserva) => {
                    const inicioMin = aMinutos(reserva.hora);
                    const finMin = reserva.horaFin
                      ? aMinutos(reserva.horaFin)
                      : inicioMin + (reserva.servicio.duracionMinutos || 45);
                    const duracion = Math.max(finMin - inicioMin, 25);

                    const topPx = (inicioMin - horaInicio * 60) * PX_POR_MINUTO + 2;
                    const heightPx = Math.max(duracion * PX_POR_MINUTO - 4, 36);
                    const esSeleccionada = reservaSeleccionadaId === reserva.id;
                    const esCorta = heightPx < 60;

                    return (
                      <button
                        key={reserva.id}
                        type="button"
                        onClick={() => onSeleccionarReserva(reserva.id)}
                        className={`agenda-grid__block ${estadoClase(reserva.estado)} ${esSeleccionada ? 'is-selected' : ''} ${esCorta ? 'is-compact' : ''}`}
                        style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                        aria-pressed={esSeleccionada}
                        title={`${reserva.cliente.nombre} ${reserva.cliente.apellido ?? ''} · ${reserva.servicio.nombre} (${reserva.hora.slice(0, 5)} - ${reserva.horaFin?.slice(0, 5) ?? ''})`}
                      >
                        <div className="agenda-grid__block-header">
                          <span className="agenda-grid__block-client text-truncate">
                            <UserRound size={11} className="me-1 flex-shrink-0" aria-hidden="true" />
                            {reserva.cliente.nombre} {reserva.cliente.apellido ?? ''}
                          </span>
                          <span className="agenda-grid__block-badge">
                            {ESTADOS_RESERVA_LABELS[reserva.estado]}
                          </span>
                        </div>
                        <div className="agenda-grid__block-service text-truncate">
                          {reserva.servicio.nombre}
                        </div>
                        {!esCorta && (
                          <div className="agenda-grid__block-time">
                            {reserva.hora.slice(0, 5)} – {reserva.horaFin ? reserva.horaFin.slice(0, 5) : '—'}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
