import { useState, type ReactNode, type SyntheticEvent } from 'react';
import { CalendarDays, CheckCircle2, RotateCcw, TrendingUp, Wallet } from 'lucide-react';
import { useAuth } from '../../../auth/AuthContext';
import { useBarberosGestion } from '../../barberos/api/barberos.facade';
import { useComisionesReporte, useIngresosReporte, usePagarComisionReporte, useServiciosReporte } from '../api/reportes.facade';
import type { FiltroReportesDTO } from '../api/reportes.dto';
import BackLink from '../../../shared/ui/BackLink';
import KyriosSpinner from '../../../shared/ui/KyriosSpinner';
import { mapApiError } from '../../../shared/lib/mapApiError';
import { useConfirm } from '../../../shared/contexts/ConfirmContext';
import { useToastContext } from '../../../shared/ui/ToastContext';
import './ReportesPage.css';

interface FiltroFormulario {
  desde: string;
  hasta: string;
  barberoId: string;
}

const fechaLocalIso = (fecha: Date) =>
  fecha.getFullYear() +
  '-' +
  String(fecha.getMonth() + 1).padStart(2, '0') +
  '-' +
  String(fecha.getDate()).padStart(2, '0');

const crearFiltroInicial = (): FiltroFormulario => {
  const ahora = new Date();
  const inicioMes = new Date(ahora.getFullYear(), ahora.getMonth(), 1, 12);
  return {
    desde: fechaLocalIso(inicioMes),
    hasta: fechaLocalIso(ahora),
    barberoId: '',
  };
};

const formatearMoneda = (valor: number, moneda = 'COP') =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: moneda,
    maximumFractionDigits: 2,
  }).format(valor);

const formatearFecha = (valor: string) => {
  const fechaIso = valor.slice(0, 10);
  const [anio, mes, dia] = fechaIso.split('-').map(Number);
  if (!anio || !mes || !dia) return '—';
  return new Intl.DateTimeFormat('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(anio, mes - 1, dia, 12));
};

export default function ReportesPage() {
  const { roles } = useAuth();
  const esAdministrador = roles.includes('SUPERADMIN') || roles.includes('ADMINISTRADOR');
  const esBarbero = roles.includes('BARBERO');
  const [borrador, setBorrador] = useState<FiltroFormulario>(crearFiltroInicial);
  const [filtros, setFiltros] = useState<FiltroReportesDTO>(() => {
    const inicial = crearFiltroInicial();
    return { desde: inicial.desde, hasta: inicial.hasta };
  });
  const [errorFiltro, setErrorFiltro] = useState<string | null>(null);
  const confirm = useConfirm();
  const { showToast } = useToastContext();

  const consultaBarberos = useBarberosGestion(esAdministrador);
  const ingresos = useIngresosReporte(filtros, esAdministrador);
  const comisiones = useComisionesReporte(filtros, esAdministrador);
  const servicios = useServiciosReporte({ ...filtros, limite: 100 }, esAdministrador || esBarbero);
  const pagarComision = usePagarComisionReporte();

  const moneda = ingresos.data?.moneda ?? comisiones.data?.moneda ?? servicios.data?.moneda ?? 'COP';
  const errorConsulta = (esAdministrador && (ingresos.error || comisiones.error)) || servicios.error;

  const aplicarFiltros = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorFiltro(null);
    if (borrador.desde && borrador.hasta && borrador.desde > borrador.hasta) {
      setErrorFiltro('La fecha inicial debe ser anterior o igual a la fecha final.');
      return;
    }

    setFiltros({
      ...(borrador.desde ? { desde: borrador.desde } : {}),
      ...(borrador.hasta ? { hasta: borrador.hasta } : {}),
      ...(esAdministrador && borrador.barberoId
        ? { barberoId: Number(borrador.barberoId) }
        : {}),
    });
  };

  const limpiarFiltros = () => {
    const inicial = crearFiltroInicial();
    setBorrador(inicial);
    setFiltros({ desde: inicial.desde, hasta: inicial.hasta });
    setErrorFiltro(null);
  };

  const registrarPago = async (reservaId: number, monto: number, nombreBarbero: string) => {
    const confirmado = await confirm({
      title: 'Registrar pago de comisión',
      message:
        'Se registrará el pago de ' +
        formatearMoneda(monto, moneda) +
        ' de la reserva #' +
        reservaId +
        ' para ' +
        nombreBarbero +
        '.',
      variant: 'primary',
      confirmLabel: 'Registrar pago',
    });
    if (!confirmado) return;

    try {
      await pagarComision.mutateAsync(reservaId);
      showToast('success', 'El pago de la comisión quedó registrado.');
    } catch (error_: unknown) {
      showToast('danger', mapApiError(error_));
    }
  };

  const recargar = () => {
    if (esAdministrador) {
      void ingresos.refetch();
      void comisiones.refetch();
    }
    void servicios.refetch();
  };

  const cargando =
    servicios.isLoading ||
    (esAdministrador && (ingresos.isLoading || comisiones.isLoading));

  if (!esAdministrador && !esBarbero) {
    return (
      <main className="reportes-page">
        <div className="alert alert-warning">Tu perfil no tiene acceso a estos reportes.</div>
      </main>
    );
  }

  return (
    <main className="reportes-page">
      <header className="reportes-page__hero p-4 p-lg-5 mb-4">
        <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
          <div>
            <span className="badge bg-primary-subtle text-primary mb-2">GESTIÓN FINANCIERA</span>
            <h1 className="h2 fw-bold mb-2">Reportes y contabilidad</h1>
            <p className="text-surface-muted mb-0" style={{ maxWidth: 680 }}>
              {esAdministrador
                ? 'Consulta ingresos, servicios realizados y liquidación de comisiones de tu barbería.'
                : 'Consulta los servicios completados asociados a tu agenda.'}
            </p>
          </div>
          <BackLink to="/dashboard">Volver al panel</BackLink>
        </div>
      </header>

      <form className="reportes-page__filter p-3 p-lg-4 mb-4" onSubmit={aplicarFiltros}>
        <div className="row g-3 align-items-end">
          <div className="col-12 col-sm-6 col-lg-3">
            <label htmlFor="reportes-desde" className="form-label fw-semibold">Desde</label>
            <input
              id="reportes-desde"
              className="form-control"
              type="date"
              value={borrador.desde}
              max={fechaLocalIso(new Date())}
              onChange={(event) => setBorrador({ ...borrador, desde: event.target.value })}
            />
          </div>
          <div className="col-12 col-sm-6 col-lg-3">
            <label htmlFor="reportes-hasta" className="form-label fw-semibold">Hasta</label>
            <input
              id="reportes-hasta"
              className="form-control"
              type="date"
              value={borrador.hasta}
              max={fechaLocalIso(new Date())}
              onChange={(event) => setBorrador({ ...borrador, hasta: event.target.value })}
            />
          </div>
          {esAdministrador && (
            <div className="col-12 col-lg-3">
              <label htmlFor="reportes-barbero" className="form-label fw-semibold">Barbero</label>
              <select
                id="reportes-barbero"
                className="form-select"
                value={borrador.barberoId}
                onChange={(event) => setBorrador({ ...borrador, barberoId: event.target.value })}
              >
                <option value="">Todos los barberos</option>
                {(consultaBarberos.data ?? []).map((barbero) => {
                  const idPerfilBarbero = barbero.barberoId ?? barbero.id;
                  return (
                    <option key={idPerfilBarbero} value={idPerfilBarbero}>
                      {barbero.nombre} {barbero.apellido}
                    </option>
                  );
                })}
              </select>
            </div>
          )}
          <div className="col-12 col-lg-auto d-flex gap-2">
            <button type="submit" className="btn btn-primary">Aplicar filtros</button>
            <button type="button" className="btn btn-outline-secondary" onClick={limpiarFiltros} aria-label="Limpiar filtros">
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
        {errorFiltro && <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">{errorFiltro}</div>}
        {esAdministrador && consultaBarberos.error && (
          <div className="form-text text-warning mt-2">No se pudo cargar el filtro de barberos; puedes consultar el total de la sede.</div>
        )}
      </form>

      {errorConsulta && (
        <div className="alert alert-warning d-flex flex-wrap align-items-center justify-content-between gap-2" role="alert">
          <span>{mapApiError(errorConsulta)}</span>
          <button type="button" className="btn btn-sm btn-outline-warning" onClick={recargar}>Reintentar</button>
        </div>
      )}

      {esAdministrador && (
        <>
          <section className="row g-3 mb-4" aria-label="Resumen financiero" aria-busy={ingresos.isFetching || comisiones.isFetching}>
            <div className="col-12 col-sm-6 col-xl-3">
              <MetricCard icon={<TrendingUp size={19} />} label="Ingresos" value={formatearMoneda(ingresos.data?.totalIngresos ?? 0, moneda)} detail={(ingresos.data?.totalReservas ?? 0) + ' servicios completados'} />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <MetricCard icon={<Wallet size={19} />} label="Comisiones" value={formatearMoneda(comisiones.data?.totalComisiones ?? 0, moneda)} detail="Total generado en el período" />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <MetricCard icon={<CheckCircle2 size={19} />} label="Caja neta" value={formatearMoneda(comisiones.data?.cajaNeta ?? 0, moneda)} detail="Ingresos menos comisiones" />
            </div>
            <div className="col-12 col-sm-6 col-xl-3">
              <MetricCard icon={<CalendarDays size={19} />} label="Pendiente de pago" value={formatearMoneda(comisiones.data?.totalPendiente ?? 0, moneda)} detail={formatearMoneda(comisiones.data?.totalPagado ?? 0, moneda) + ' ya pagados'} />
            </div>
          </section>

          <ReportesSection title="Ingresos por barbero" subtitle="Suma de servicios completados según el rango seleccionado">
            <div className="table-responsive">
              <table className="table reportes-page__table mb-0">
                <thead><tr><th className="ps-4">Barbero</th><th>Servicios</th><th className="text-end pe-4">Ingresos</th></tr></thead>
                <tbody>
                  {(ingresos.data?.porBarbero ?? []).map((fila) => (
                    <tr key={fila.barberoId}>
                      <td className="ps-4 fw-semibold">{fila.nombre}</td>
                      <td>{fila.reservas}</td>
                      <td className="text-end pe-4 fw-semibold">{formatearMoneda(fila.ingresos, moneda)}</td>
                    </tr>
                  ))}
                  {(!ingresos.data?.porBarbero.length) && <tr><td colSpan={3} className="reportes-page__empty">No hay ingresos para este período.</td></tr>}
                </tbody>
              </table>
            </div>
          </ReportesSection>

          <ReportesSection title="Comisiones por barbero" subtitle="Pagado, pendiente y caja neta de las comisiones">
            <div className="table-responsive">
              <table className="table reportes-page__table mb-0">
                <thead><tr><th className="ps-4">Barbero</th><th>Porcentaje</th><th>Ingresos</th><th>Comisión</th><th>Pagado</th><th className="text-end pe-4">Pendiente</th></tr></thead>
                <tbody>
                  {(comisiones.data?.porBarbero ?? []).map((fila) => (
                    <tr key={fila.barberoId}>
                      <td className="ps-4 fw-semibold">{fila.nombre}</td>
                      <td>{fila.porcentaje}%</td>
                      <td>{formatearMoneda(fila.ingresos, moneda)}</td>
                      <td>{formatearMoneda(fila.comision, moneda)}</td>
                      <td>{formatearMoneda(fila.pagado, moneda)}</td>
                      <td className="text-end pe-4 fw-semibold">{formatearMoneda(fila.pendiente, moneda)}</td>
                    </tr>
                  ))}
                  {(!comisiones.data?.porBarbero.length) && <tr><td colSpan={6} className="reportes-page__empty">No hay comisiones para este período.</td></tr>}
                </tbody>
              </table>
            </div>
          </ReportesSection>

          <ReportesSection title="Comisiones pendientes" subtitle="Registra el pago para actualizar la liquidación">
            <div className="table-responsive">
              <table className="table reportes-page__table mb-0">
                <thead><tr><th className="ps-4">Reserva</th><th>Fecha</th><th>Barbero</th><th>Valor</th><th className="text-end pe-4">Acción</th></tr></thead>
                <tbody>
                  {(comisiones.data?.pendientes ?? []).map((pendiente) => (
                    <tr key={pendiente.reservaId}>
                      <td className="ps-4 fw-semibold">#{pendiente.reservaId}</td>
                      <td>{formatearFecha(pendiente.fecha)}</td>
                      <td>{pendiente.barbero}</td>
                      <td>{formatearMoneda(pendiente.monto, moneda)}</td>
                      <td className="text-end pe-4">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          disabled={pagarComision.isPending}
                          onClick={() => void registrarPago(pendiente.reservaId, pendiente.monto, pendiente.barbero)}
                        >
                          Registrar pago
                        </button>
                      </td>
                    </tr>
                  ))}
                  {(!comisiones.data?.pendientes.length) && <tr><td colSpan={5} className="reportes-page__empty">No hay pagos pendientes.</td></tr>}
                </tbody>
              </table>
            </div>
          </ReportesSection>
        </>
      )}

      <ReportesSection title="Servicios completados" subtitle={esAdministrador ? 'Detalle de reservas completadas en el período' : 'Tus reservas completadas'}>
        {cargando && !servicios.data ? (
          <div className="d-flex justify-content-center py-5"><KyriosSpinner /></div>
        ) : (
          <div className="table-responsive">
            <table className="table reportes-page__table mb-0">
              <thead><tr><th className="ps-4">Fecha</th><th>Hora</th><th>Servicio</th>{esAdministrador && <th>Barbero</th>}<th>Valor</th><th className="text-end pe-4">Comisión</th></tr></thead>
              <tbody>
                {(servicios.data?.servicios ?? []).map((fila) => (
                  <tr key={fila.reservaId}>
                    <td className="ps-4">{formatearFecha(fila.fecha)}</td>
                    <td>{fila.horaInicio}</td>
                    <td className="fw-semibold">{fila.servicio}</td>
                    {esAdministrador && <td>{fila.barbero}</td>}
                    <td>{formatearMoneda(fila.precio, servicios.data?.moneda)}</td>
                    <td className="text-end pe-4">
                      <span className={`badge rounded-pill ${fila.estadoComision === 'PAGADA' ? 'text-bg-success' : 'text-bg-warning'}`}>
                        {fila.estadoComision === 'PAGADA' ? 'Pagada' : 'Pendiente'}
                      </span>
                    </td>
                  </tr>
                ))}
                {(!servicios.data?.servicios.length) && <tr><td colSpan={esAdministrador ? 6 : 5} className="reportes-page__empty">No hay servicios completados para este período.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </ReportesSection>

      {servicios.data && servicios.data.total >= servicios.data.limite && (
        <p className="small text-surface-muted text-center mt-3">
          Se muestran hasta {servicios.data.limite} servicios. Ajusta las fechas para consultar otro período.
        </p>
      )}
    </main>
  );
}

function MetricCard({
  icon,
  label,
  value,
  detail,
}: Readonly<{
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
}>) {
  return (
    <article className="reportes-page__metric">
      <div className="d-flex align-items-center gap-3 mb-3">
        <span className="reportes-page__metric-icon">{icon}</span>
        <span className="small text-surface-muted fw-semibold">{label}</span>
      </div>
      <strong className="h4 fw-bold d-block mb-1 text-truncate" title={value}>{value}</strong>
      <span className="small text-surface-muted">{detail}</span>
    </article>
  );
}

function ReportesSection({
  title,
  subtitle,
  children,
}: Readonly<{
  title: string;
  subtitle: string;
  children: ReactNode;
}>) {
  return (
    <section className="reportes-page__section mb-4">
      <header className="reportes-page__section-header">
        <div>
          <h2 className="h5 fw-bold mb-1">{title}</h2>
          <p className="small text-surface-muted mb-0">{subtitle}</p>
        </div>
      </header>
      {children}
    </section>
  );
}
