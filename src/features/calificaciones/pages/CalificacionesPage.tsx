import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { MessageSquareText, RotateCcw, Star, ThumbsUp, UsersRound } from 'lucide-react';
import { useAuth } from '../../../auth/AuthContext';
import BackLink from '../../../shared/ui/BackLink';
import { mapApiError } from '../../../shared/lib/mapApiError';
import {
  useEstadisticasCalificacionesBarberos,
  useEstadisticasCalificacionesServicios,
  useEstadisticasGeneralesCalificaciones,
  useListadoCalificaciones,
} from '../api/calificaciones.facade';
import type {
  DistribucionEstrellasDTO,
  FiltroCalificacionesDTO,
  FiltroEstadisticasCalificacionesDTO,
} from '../api/calificaciones.dto';
import './CalificacionesPage.css';

interface FiltroFormulario {
  desde: string;
  hasta: string;
  estrellas: string;
  barberoId: string;
  servicioId: string;
}

function fechaLocalIso(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function formatearFechaHora(valor: string): string {
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return valor;
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(fecha);
}

function promedioTexto(valor: number | null | undefined): string {
  return valor === null || valor === undefined ? '—' : valor.toFixed(2);
}

function nombreCompleto(nombre: string, apellido: string | null): string {
  return `${nombre} ${apellido ?? ''}`.trim();
}

function DistribucionEstrellas({ distribucion, total }: { distribucion: DistribucionEstrellasDTO; total: number }) {
  return (
    <div className="ratings-distribution">
      {[5, 4, 3, 2, 1].map((estrella) => {
        const cantidad = distribucion[`estrellas${estrella}` as keyof DistribucionEstrellasDTO];
        const porcentaje = total ? (cantidad / total) * 100 : 0;
        return (
          <div key={estrella} className="ratings-distribution__row">
            <span className="ratings-distribution__label"><Star size={13} fill="currentColor" /> {estrella}</span>
            <div className="progress" role="progressbar" aria-label={`${cantidad} calificaciones de ${estrella} estrellas`} aria-valuenow={cantidad} aria-valuemin={0} aria-valuemax={total}>
              <div className="progress-bar" style={{ width: `${porcentaje}%` }} />
            </div>
            <span className="ratings-distribution__count">{cantidad}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function CalificacionesPage() {
  const { roles } = useAuth();
  const puedeConsultar = roles.includes('SUPERADMIN') || roles.includes('ADMINISTRADOR');
  const [borrador, setBorrador] = useState<FiltroFormulario>({ desde: '', hasta: '', estrellas: '', barberoId: '', servicioId: '' });
  const [filtrosFechas, setFiltrosFechas] = useState<FiltroEstadisticasCalificacionesDTO>({});
  const [filtroListado, setFiltroListado] = useState<FiltroCalificacionesDTO>({ pagina: 1, porPagina: 10, ordenarPor: 'creadoEn', orden: 'desc' });
  const [errorFiltro, setErrorFiltro] = useState<string | null>(null);

  const general = useEstadisticasGeneralesCalificaciones(filtrosFechas, puedeConsultar);
  const barberos = useEstadisticasCalificacionesBarberos(filtrosFechas, puedeConsultar);
  const servicios = useEstadisticasCalificacionesServicios(filtrosFechas, puedeConsultar);
  const listado = useListadoCalificaciones(filtroListado, puedeConsultar);

  const aplicarFiltros = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorFiltro(null);
    if (borrador.desde && borrador.hasta && borrador.desde > borrador.hasta) {
      setErrorFiltro('La fecha inicial debe ser anterior o igual a la fecha final.');
      return;
    }
    const rango = {
      ...(borrador.desde ? { desde: borrador.desde } : {}),
      ...(borrador.hasta ? { hasta: borrador.hasta } : {}),
    };
    setFiltrosFechas(rango);
    setFiltroListado({
      ...rango,
      ...(borrador.estrellas ? { estrellas: Number(borrador.estrellas) } : {}),
      ...(borrador.barberoId ? { barberoId: Number(borrador.barberoId) } : {}),
      ...(borrador.servicioId ? { servicioId: Number(borrador.servicioId) } : {}),
      pagina: 1,
      porPagina: 10,
      ordenarPor: 'creadoEn',
      orden: 'desc',
    });
  };

  const limpiarFiltros = () => {
    setBorrador({ desde: '', hasta: '', estrellas: '', barberoId: '', servicioId: '' });
    setFiltrosFechas({});
    setFiltroListado({ pagina: 1, porPagina: 10, ordenarPor: 'creadoEn', orden: 'desc' });
    setErrorFiltro(null);
  };

  const avanzarPagina = (delta: number) => {
    const maximo = listado.data?.paginacion.totalPaginas ?? 1;
    setFiltroListado((actual) => ({ ...actual, pagina: Math.min(maximo, Math.max(1, (actual.pagina ?? 1) + delta)) }));
  };

  const errorConsulta = general.error || barberos.error || servicios.error || listado.error;
  const cargando = general.isLoading || barberos.isLoading || servicios.isLoading || listado.isLoading;
  const paginas = listado.data?.paginacion;
  const nombreDistribucion = useMemo(() => general.data?.distribucion, [general.data?.distribucion]);

  if (!puedeConsultar) {
    return <main className="ratings-page"><div className="alert alert-warning">Esta sección está disponible para administración.</div></main>;
  }

  return (
    <main className="ratings-page">
      <header className="ratings-page__hero p-4 p-lg-5 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <span className="badge text-bg-primary mb-2">EXPERIENCIA DEL CLIENTE</span>
            <h1 className="h2 fw-bold mb-2">Calificaciones</h1>
            <p className="text-body-secondary mb-0">Consulta la opinión de tus clientes y el desempeño de los servicios.</p>
          </div>
          <BackLink to="/dashboard">Volver al panel</BackLink>
        </div>
      </header>

      <form className="ratings-page__filters card border-0 shadow-sm p-3 p-lg-4 mb-4" onSubmit={aplicarFiltros}>
        <div className="row g-3 align-items-end">
          <div className="col-12 col-sm-6 col-lg-3">
            <label className="form-label fw-semibold" htmlFor="rating-from">Desde</label>
            <input id="rating-from" type="date" className="form-control" max={fechaLocalIso(new Date())} value={borrador.desde} onChange={(event) => setBorrador({ ...borrador, desde: event.target.value })} />
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <label className="form-label fw-semibold" htmlFor="rating-to">Hasta</label>
            <input id="rating-to" type="date" className="form-control" max={fechaLocalIso(new Date())} value={borrador.hasta} onChange={(event) => setBorrador({ ...borrador, hasta: event.target.value })} />
          </div>
          <div className="col-12 col-sm-6 col-lg-2">
            <label className="form-label fw-semibold" htmlFor="rating-stars">Estrellas</label>
            <select id="rating-stars" className="form-select" value={borrador.estrellas} onChange={(event) => setBorrador({ ...borrador, estrellas: event.target.value })}>
              <option value="">Todas</option>
              {[5, 4, 3, 2, 1].map((valor) => <option key={valor} value={valor}>{valor} estrellas</option>)}
            </select>
          </div>
          <div className="col-12 col-sm-6 col-lg-2">
            <label className="form-label fw-semibold" htmlFor="rating-barber">Barbero</label>
            <select id="rating-barber" className="form-select" value={borrador.barberoId} onChange={(event) => setBorrador({ ...borrador, barberoId: event.target.value })}>
              <option value="">Todos</option>
              {(barberos.data?.datos ?? []).map((item) => <option key={item.barberoId} value={item.barberoId}>{nombreCompleto(item.nombre, item.apellido)}</option>)}
            </select>
          </div>
          <div className="col-12 col-sm-6 col-lg-2">
            <label className="form-label fw-semibold" htmlFor="rating-service">Servicio</label>
            <select id="rating-service" className="form-select" value={borrador.servicioId} onChange={(event) => setBorrador({ ...borrador, servicioId: event.target.value })}>
              <option value="">Todos</option>
              {(servicios.data?.datos ?? []).map((item) => <option key={item.servicioId} value={item.servicioId}>{item.nombre}</option>)}
            </select>
          </div>
          <div className="col-12 col-lg-auto d-flex gap-2">
            <button type="submit" className="btn btn-primary">Aplicar filtros</button>
            <button type="button" className="btn btn-outline-secondary" onClick={limpiarFiltros} aria-label="Limpiar filtros"><RotateCcw size={16} /></button>
          </div>
        </div>
        <p className="small text-body-secondary mb-0 mt-3">El rango de fechas filtra el registro de las opiniones y el período de las reservas calificadas en las estadísticas.</p>
        {errorFiltro && <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">{errorFiltro}</div>}
      </form>

      {errorConsulta && (
        <div className="alert alert-warning d-flex flex-wrap align-items-center justify-content-between gap-2" role="alert">
          <span>No fue posible cargar todas las calificaciones. {mapApiError(errorConsulta)}</span>
          <button className="btn btn-sm btn-outline-warning" type="button" onClick={() => { void general.refetch(); void barberos.refetch(); void servicios.refetch(); void listado.refetch(); }}>Reintentar</button>
        </div>
      )}

      <section className="row g-3 mb-4" aria-label="Resumen de opiniones" aria-busy={cargando}>
        <div className="col-12 col-sm-6 col-xl-3"><Metric icon={<Star size={19} />} label="Promedio" value={`${promedioTexto(general.data?.promedio)} / 5`} detail="Calificación general" /></div>
        <div className="col-12 col-sm-6 col-xl-3"><Metric icon={<MessageSquareText size={19} />} label="Opiniones" value={general.data?.totalValoraciones ?? '—'} detail="Valoraciones recibidas" /></div>
        <div className="col-12 col-sm-6 col-xl-3"><Metric icon={<ThumbsUp size={19} />} label="Participación" value={general.data ? `${general.data.participacionClientes.toFixed(1)}%` : '—'} detail={`${general.data?.reservasCalificadas ?? 0} de ${general.data?.reservasCompletadas ?? 0} reservas completadas`} /></div>
        <div className="col-12 col-sm-6 col-xl-3"><Metric icon={<UsersRound size={19} />} label="Pendientes" value={general.data?.reservasPendientes ?? '—'} detail="Reservas completadas sin opinión" /></div>
      </section>

      <section className="row g-3 mb-4">
        <div className="col-12 col-xl-4">
          <article className="ratings-page__panel h-100">
            <h2 className="h5 fw-bold mb-3">Distribución de estrellas</h2>
            {nombreDistribucion ? <DistribucionEstrellas distribucion={nombreDistribucion} total={general.data?.totalValoraciones ?? 0} /> : <p className="text-body-secondary mb-0">{cargando ? 'Cargando…' : 'Aún no hay opiniones.'}</p>}
          </article>
        </div>
        <div className="col-12 col-xl-4">
          <article className="ratings-page__panel h-100">
            <h2 className="h5 fw-bold mb-3">Por barbero</h2>
            {(barberos.data?.datos.length ?? 0) > 0 ? (
              <div className="ratings-ranking-list">
                {barberos.data?.datos.slice(0, 6).map((item) => (
                  <div className="ratings-ranking-list__item" key={item.barberoId}>
                    <span className="text-truncate">{nombreCompleto(item.nombre, item.apellido)}</span>
                    <strong><Star size={14} fill="currentColor" /> {promedioTexto(item.promedio)} <small>({item.totalValoraciones})</small></strong>
                  </div>
                ))}
              </div>
            ) : <p className="text-body-secondary mb-0">{cargando ? 'Cargando…' : 'Aún no hay opiniones por barbero.'}</p>}
          </article>
        </div>
        <div className="col-12 col-xl-4">
          <article className="ratings-page__panel h-100">
            <h2 className="h5 fw-bold mb-3">Por servicio</h2>
            {(servicios.data?.datos.length ?? 0) > 0 ? (
              <div className="ratings-ranking-list">
                {servicios.data?.datos.slice(0, 6).map((item) => (
                  <div className="ratings-ranking-list__item" key={item.servicioId}>
                    <span className="text-truncate">{item.nombre}</span>
                    <strong><Star size={14} fill="currentColor" /> {promedioTexto(item.promedio)} <small>({item.totalValoraciones})</small></strong>
                  </div>
                ))}
              </div>
            ) : <p className="text-body-secondary mb-0">{cargando ? 'Cargando…' : 'Aún no hay opiniones por servicio.'}</p>}
          </article>
        </div>
      </section>

      <section className="ratings-page__panel">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h2 className="h5 fw-bold mb-1">Opiniones recientes</h2>
            <p className="small text-body-secondary mb-0">{paginas ? `${paginas.total} opiniones encontradas` : 'Cargando opiniones…'}</p>
          </div>
          {paginas && <span className="badge text-bg-light border">Página {paginas.pagina} de {paginas.totalPaginas || 1}</span>}
        </div>
        {listado.isLoading ? <p className="text-body-secondary py-3 mb-0">Cargando opiniones…</p> : (listado.data?.datos.length ?? 0) === 0 ? (
          <div className="ratings-page__empty">No hay opiniones que coincidan con estos filtros.</div>
        ) : (
          <div className="ratings-review-list">
            {listado.data?.datos.map((item) => (
              <article className="ratings-review" key={item.id}>
                <div className="ratings-review__top">
                  <div>
                    <div className="fw-bold">{nombreCompleto(item.cliente.nombre, item.cliente.apellido)}</div>
                    <div className="small text-body-secondary">{item.servicio.nombre} · {nombreCompleto(item.barbero.nombre, item.barbero.apellido)}</div>
                  </div>
                  <div className="ratings-review__score" aria-label={`${item.estrellas} de 5 estrellas`}>
                    {Array.from({ length: 5 }, (_, index) => <Star key={index} size={15} fill={index < item.estrellas ? 'currentColor' : 'none'} />)}
                  </div>
                </div>
                {item.comentario && <p className="ratings-review__comment mb-2">“{item.comentario}”</p>}
                <div className="ratings-review__meta">Reserva #{item.reservaId} · {item.reserva.fecha} a las {item.reserva.horaInicio} · Opinión recibida {formatearFechaHora(item.creadoEn)}</div>
              </article>
            ))}
          </div>
        )}
        <div className="d-flex align-items-center justify-content-between gap-2 mt-3">
          <button type="button" className="btn btn-outline-secondary btn-sm" disabled={!paginas || paginas.pagina <= 1 || listado.isFetching} onClick={() => avanzarPagina(-1)}>Anterior</button>
          <span className="small text-body-secondary">{paginas ? `${paginas.total} en total` : ''}</span>
          <button type="button" className="btn btn-outline-secondary btn-sm" disabled={!paginas || paginas.pagina >= paginas.totalPaginas || listado.isFetching} onClick={() => avanzarPagina(1)}>Siguiente</button>
        </div>
      </section>
    </main>
  );
}

function Metric({ icon, label, value, detail }: { icon: ReactNode; label: string; value: string | number; detail: string }) {
  return (
    <article className="ratings-page__metric">
      <div className="ratings-page__metric-icon" aria-hidden="true">{icon}</div>
      <div className="small text-body-secondary">{label}</div>
      <div className="h3 fw-bold mb-1">{value}</div>
      <div className="small text-body-secondary">{detail}</div>
    </article>
  );
}
