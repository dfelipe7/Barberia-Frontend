import { useMemo } from 'react';
import { Ban, CalendarDays, Clock, Eye, EyeOff, UserRound } from 'lucide-react';
import type { CitaAgendaBarberoDTO, EstadoReservaDTO } from '../api/reservas.dto';
import type { DiaSemanaApi } from '../../horarios/api/horarios.dto';
import { useMiHorario } from '../../horarios/api/horarios.facade';
import { ESTADOS_RESERVA_LABELS, hoyISO } from '../lib/reservaFechas';
import '../pages/ReservasAdministrativasPage.css';

interface DiaSemanaAgenda {
  fecha: string;
  titulo: string;
  reservas: readonly CitaAgendaBarberoDTO[];
}

interface AgendaSemanalBarberoGridProps {
  readonly dias: readonly DiaSemanaAgenda[];
  readonly reservaSeleccionadaId: number | null;
  readonly onSeleccionarReserva: (id: number) => void;
  readonly mostrarCanceladas: boolean;
  readonly onToggleMostrarCanceladas: () => void;
}

const HORA_INICIO_DEFAULT = 9;
const HORA_FIN_DEFAULT = 20;
const PX_POR_MINUTO = 1.25;

function aMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

const DIAS_JS_A_API: readonly DiaSemanaApi[] = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

function obtenerDiaApi(fechaISO: string): DiaSemanaApi {
  const [anio, mes, dia] = fechaISO.split('-').map(Number);
  const idx = new Date(anio, mes - 1, dia, 12).getDay();
  return DIAS_JS_A_API[idx] ?? 'MONDAY';
}

function etiquetaDiaCorto(fechaISO: string): { diaSem: string; numDia: string } {
  const [anio, mes, dia] = fechaISO.split('-').map(Number);
  const fechaObj = new Date(anio, mes - 1, dia, 12);
  const diaSem = new Intl.DateTimeFormat('es-CO', { weekday: 'short' })
    .format(fechaObj)
    .replace('.', '');
  const numDia = new Intl.DateTimeFormat('es-CO', { day: '2-digit' }).format(fechaObj);
  return {
    diaSem: diaSem.charAt(0).toUpperCase() + diaSem.slice(1),
    numDia,
  };
}

export default function AgendaSemanalBarberoGrid({
  dias,
  reservaSeleccionadaId,
  onSeleccionarReserva,
  mostrarCanceladas,
  onToggleMostrarCanceladas,
}: AgendaSemanalBarberoGridProps) {
  const hoy = useMemo(() => hoyISO(), []);
  const { data: miHorario, isSuccess: horarioCargado } = useMiHorario();

  const horasLaboralesPorDia = useMemo(() => {
    const mapa = new Map<DiaSemanaApi, Set<number>>();
    for (const franja of miHorario?.franjas ?? []) {
      const iniH = Math.floor(aMinutos(franja.startTime) / 60);
      const finH = Math.ceil(aMinutos(franja.endTime) / 60);
      let setHoras = mapa.get(franja.dayOfWeek);
      if (!setHoras) {
        setHoras = new Set<number>();
        mapa.set(franja.dayOfWeek, setHoras);
      }
      for (let h = iniH; h < finH; h++) {
        setHoras.add(h);
      }
    }
    return mapa;
  }, [miHorario]);

  const { vigentesPorDia, totalVigentes, canceladasSemana } = useMemo(() => {
    const mapa = new Map<string, CitaAgendaBarberoDTO[]>();
    const canceladas: CitaAgendaBarberoDTO[] = [];
    let total = 0;

    for (const dia of dias) {
      const vigentes: CitaAgendaBarberoDTO[] = [];
      for (const r of dia.reservas) {
        if (r.estado === 'CANCELLED') {
          canceladas.push(r);
        } else {
          vigentes.push(r);
          total += 1;
        }
      }
      mapa.set(dia.fecha, vigentes);
    }

    canceladas.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.hora.localeCompare(b.hora));
    return { vigentesPorDia: mapa, totalVigentes: total, canceladasSemana: canceladas };
  }, [dias]);

  const { horaInicio, horaFin, horas } = useMemo(() => {
    let minH = HORA_INICIO_DEFAULT;
    let maxH = HORA_FIN_DEFAULT;

    for (const lista of vigentesPorDia.values()) {
      for (const r of lista) {
        const iniH = Math.floor(aMinutos(r.hora) / 60);
        const finMin = r.horaFin
          ? aMinutos(r.horaFin)
          : aMinutos(r.hora) + (r.servicio.duracionMinutos || 45);
        const finH = Math.ceil(finMin / 60);
        if (iniH < minH) minH = Math.max(0, iniH);
        if (finH > maxH) maxH = Math.min(24, finH);
      }
    }

    const listaHoras: number[] = [];
    for (let h = minH; h < maxH; h++) {
      listaHoras.push(h);
    }
    return { horaInicio: minH, horaFin: maxH, horas: listaHoras };
  }, [vigentesPorDia]);

  const alturaTotalPx = (horaFin - horaInicio) * 60 * PX_POR_MINUTO;
  const estadoClase = (estado: EstadoReservaDTO) => `agenda-grid__block--${estado.toLowerCase()}`;

  const canceladasCount = canceladasSemana.length;
  let textoBotonCanceladas = 'Ver canceladas';
  if (mostrarCanceladas) {
    textoBotonCanceladas =
      canceladasCount > 0 ? `Ocultar canceladas (${canceladasCount})` : 'Ocultar canceladas';
  } else if (canceladasCount > 0) {
    textoBotonCanceladas = `Ver canceladas (${canceladasCount})`;
  }

  return (
    <div className="agenda-grid">
      <div className="agenda-grid__toolbar">
        <div className="agenda-grid__date-label">
          <CalendarDays size={16} className="text-primary flex-shrink-0" aria-hidden="true" />
          <span>Planificación semanal</span>
          <span className="agenda-grid__count-pill">
            {totalVigentes} {totalVigentes === 1 ? 'cita' : 'citas'}
          </span>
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

      <div className="agenda-grid__scroll-wrap">
        <div
          className="agenda-grid__canvas"
          style={{
            gridTemplateColumns: `68px repeat(${dias.length}, minmax(145px, 1fr))`,
          }}
        >
          {/* Cabecera: Reloj + 7 días de la semana */}
          <div className="agenda-grid__corner" aria-hidden="true">
            <Clock size={18} />
          </div>

          {dias.map((dia) => {
            const citasDia = vigentesPorDia.get(dia.fecha) ?? [];
            const { diaSem, numDia } = etiquetaDiaCorto(dia.fecha);
            const esHoy = dia.fecha === hoy;
            const horasDia = horasLaboralesPorDia.get(obtenerDiaApi(dia.fecha));
            const esDiaLibre = Boolean(
              horarioCargado && (!horasDia || horasDia.size === 0) && citasDia.length === 0,
            );
            const textoCitas =
              citasDia.length === 0
                ? 'Sin citas'
                : `${citasDia.length} ${citasDia.length === 1 ? 'cita' : 'citas'}`;

            return (
              <div
                key={dia.fecha}
                className={`agenda-grid__barber-header ${esHoy ? 'agenda-grid__day-header--today' : ''} ${esDiaLibre ? 'agenda-grid__barber-header--off' : ''}`}
              >
                <div className={`agenda-grid__day-pill ${esHoy ? 'is-today' : ''}`}>
                  <span>{diaSem}</span>
                  <strong>{numDia}</strong>
                </div>
                <div className="agenda-grid__barber-meta">
                  <strong>
                    {esHoy ? 'Hoy' : diaSem} {numDia}
                  </strong>
                  {esDiaLibre ? (
                    <span className="agenda-grid__off-badge">No labora</span>
                  ) : (
                    <span>{textoCitas}</span>
                  )}
                </div>
              </div>
            );
          })}

          {/* Columna de Horas */}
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

          {/* Columnas por Día */}
          {dias.map((dia) => {
            const citasDia = vigentesPorDia.get(dia.fecha) ?? [];
            const esHoy = dia.fecha === hoy;
            const horasDia = horasLaboralesPorDia.get(obtenerDiaApi(dia.fecha));
            const esDiaLibre = Boolean(
              horarioCargado && (!horasDia || horasDia.size === 0) && citasDia.length === 0,
            );
            return (
              <div
                key={dia.fecha}
                className={`agenda-grid__barber-col ${esHoy ? 'agenda-grid__day-col--today' : ''} ${esDiaLibre ? 'agenda-grid__barber-col--off' : ''}`}
                style={{ height: `${alturaTotalPx}px` }}
              >
                {horas.map((h) => {
                  const tieneCitaEnHora = citasDia.some((r) => {
                    const iniH = Math.floor(aMinutos(r.hora) / 60);
                    const finMin = r.horaFin
                      ? aMinutos(r.horaFin)
                      : aMinutos(r.hora) + (r.servicio.duracionMinutos || 45);
                    return h >= iniH && h < Math.ceil(finMin / 60);
                  });
                  const fueraDeHorario = Boolean(
                    horarioCargado &&
                      !esDiaLibre &&
                      !tieneCitaEnHora &&
                      !horasDia?.has(h),
                  );
                  return (
                    <div
                      key={h}
                      className={`agenda-grid__hour-line ${fueraDeHorario ? 'agenda-grid__hour-line--off' : ''}`}
                      style={{ height: `${60 * PX_POR_MINUTO}px` }}
                      title={fueraDeHorario ? 'Fuera de tu horario laboral' : undefined}
                    />
                  );
                })}

                {esDiaLibre && (
                  <div className="agenda-grid__off-banner">
                    <span>Día libre</span>
                  </div>
                )}

                {citasDia.map((reserva) => {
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
                      title={`${reserva.cliente.nombre} · ${reserva.servicio.nombre} (${reserva.hora.slice(0, 5)} - ${reserva.horaFin.slice(0, 5)})`}
                    >
                      <div className="agenda-grid__block-header">
                        <span className="agenda-grid__block-client text-truncate">
                          <UserRound size={11} className="me-1 flex-shrink-0" aria-hidden="true" />
                          {reserva.cliente.nombre}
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
                          {reserva.hora.slice(0, 5)} – {reserva.horaFin.slice(0, 5)}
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

      {mostrarCanceladas && (
        <section
          className="agenda-grid__cancelled-panel"
          aria-label="Citas canceladas de la semana"
        >
          <div className="agenda-grid__cancelled-header">
            <span className="agenda-grid__cancelled-title">
              <Ban size={15} aria-hidden="true" />
              <span>Citas canceladas de la semana ({canceladasCount})</span>
            </span>
          </div>

          {canceladasCount === 0 ? (
            <p className="agenda-grid__cancelled-empty mb-0">
              No hay citas canceladas en esta semana.
            </p>
          ) : (
            <div className="agenda-grid__cancelled-list">
              {canceladasSemana.map((reserva) => {
                const esSeleccionada = reservaSeleccionadaId === reserva.id;
                const { diaSem, numDia } = etiquetaDiaCorto(reserva.fecha);
                return (
                  <button
                    key={reserva.id}
                    type="button"
                    onClick={() => onSeleccionarReserva(reserva.id)}
                    className={`agenda-grid__cancelled-card ${esSeleccionada ? 'is-selected' : ''}`}
                    aria-pressed={esSeleccionada}
                  >
                    <div className="agenda-grid__cancelled-time">
                      {diaSem} {numDia} · {reserva.hora.slice(0, 5)}
                    </div>
                    <div className="agenda-grid__cancelled-main">
                      <strong className="text-truncate">{reserva.cliente.nombre}</strong>
                      <span className="agenda-grid__cancelled-meta text-truncate">
                        {reserva.servicio.nombre}
                      </span>
                    </div>
                    <span className="agenda-grid__cancelled-badge">Cancelada</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
