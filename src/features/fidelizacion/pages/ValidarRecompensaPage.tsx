import { useState, type SyntheticEvent } from 'react';
import { isAxiosError } from 'axios';
import { Check, Gift, Search, Settings } from 'lucide-react';
import BackLink from '../../../shared/ui/BackLink';
import { useAuth } from '../../../auth/AuthContext';
import { useConfirm } from '../../../shared/contexts/ConfirmContext';
import { useToastContext } from '../../../shared/ui/ToastContext';
import type { RecompensaFidelizacionDTO } from '../../reservas/api/reservas.dto';
import { TabFidelizacion } from '../../negocio/components/TabFidelizacion';
import { useCanjearRecompensa, useRecompensasPorTelefono } from '../api/fidelizacion.facade';
import './ValidarRecompensaPage.css';

const fechaLegible = (valor?: string | null) => {
  if (!valor) return 'Sin fecha registrada';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return 'Sin fecha registrada';
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' }).format(fecha);
};

const estadoLabel: Record<RecompensaFidelizacionDTO['estado'], string> = {
  DISPONIBLE: 'Disponible',
  CANJEADA: 'Canjeada',
  VENCIDA: 'Vencida',
};

export default function ValidarRecompensaPage() {
  const { roles } = useAuth();
  const puedeConfigurar = roles.includes('SUPERADMIN') || roles.includes('ADMINISTRADOR');
  const [tabActiva, setTabActiva] = useState<'recompensas' | 'configuracion'>('recompensas');
  const [telefono, setTelefono] = useState('');
  const [telefonoBuscado, setTelefonoBuscado] = useState('');
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const consulta = useRecompensasPorTelefono(telefonoBuscado, Boolean(telefonoBuscado));
  const canjear = useCanjearRecompensa();
  const confirmar = useConfirm();
  const { showToast } = useToastContext();

  const buscar = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    const valor = telefono.trim();
    setErrorFormulario(null);
    if (valor.includes('@')) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)) {
        setErrorFormulario('Ingresa un correo electrónico válido.');
        return;
      }
      setTelefonoBuscado(valor);
      return;
    }
    const soloDigitos = valor.replace(/\D/g, '');
    if (soloDigitos.length < 7 || soloDigitos.length > 15) {
      setErrorFormulario('Ingresa un teléfono válido o un correo electrónico para buscar al cliente.');
      return;
    }
    setTelefonoBuscado(valor);
  };

  const confirmarCanje = async (recompensa: RecompensaFidelizacionDTO) => {
    const aceptado = await confirmar({
      title: 'Confirmar redención',
      message: `Se marcará “${recompensa.descripcion}” como utilizada. Esta acción no se puede revertir.`,
      confirmLabel: 'Validar y redimir',
      cancelLabel: 'Volver',
      variant: 'warning',
    });
    if (!aceptado) return;
    try {
      await canjear.mutateAsync(recompensa.id);
      showToast('success', 'La recompensa quedó redimida.');
      void consulta.refetch();
    } catch {
      showToast('danger', 'No se pudo registrar el canje. Confirma que el beneficio siga disponible e inténtalo de nuevo.');
    }
  };

  const cliente = consulta.data?.cliente;
  const tarjetaActual = consulta.data?.tarjetaActual;
  const metaTarjeta = consulta.data?.meta ?? 10;
  const tarjetasCompletadas = consulta.data?.tarjetasCompletadas ?? [];
  const recompensas = consulta.data?.recompensas ?? [];
  const esNoEncontrado = isAxiosError(consulta.error) && consulta.error.response?.status === 404;

  return (
    <main className="fidelizacion-staff-page container-fluid py-4 px-3 px-lg-4">
      <header className="fidelizacion-staff-page__hero mb-4">
        <div>
          <span className="badge bg-primary-subtle text-primary mb-2">PROGRAMA DE BENEFICIOS</span>
          <h1 className="h2 fw-bold mb-2">Fidelización</h1>
          <p className="text-surface-muted mb-0">
            Valida recompensas de clientes{puedeConfigurar ? ' y configura los sellos y premios de la tarjeta.' : '.'}
          </p>
        </div>
        <BackLink to="/dashboard">Volver al panel</BackLink>
      </header>

      {puedeConfigurar && (
        <div className="fidelizacion-staff-page__tabs">
          <button
            type="button"
            onClick={() => setTabActiva('recompensas')}
            className={`btn btn-sm d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill fw-semibold ${
              tabActiva === 'recompensas'
                ? 'btn-dark text-white shadow-sm'
                : 'btn-light border text-body-secondary bg-body-tertiary'
            }`}
          >
            <Gift size={15} /> Validar premios
          </button>
          <button
            type="button"
            onClick={() => setTabActiva('configuracion')}
            className={`btn btn-sm d-inline-flex align-items-center gap-2 px-3 py-2 rounded-pill fw-semibold ${
              tabActiva === 'configuracion'
                ? 'btn-dark text-white shadow-sm'
                : 'btn-light border text-body-secondary bg-body-tertiary'
            }`}
          >
            <Settings size={15} /> Configurar tarjeta
          </button>
        </div>
      )}

      {tabActiva === 'configuracion' && puedeConfigurar ? (
        <TabFidelizacion />
      ) : (
        <>
          <section className="fidelizacion-staff-page__panel p-3 p-lg-4 mb-4" aria-labelledby="buscar-recompensa-titulo">
        <h2 id="buscar-recompensa-titulo" className="h5 fw-bold mb-1">Buscar cliente</h2>
        <p className="text-surface-muted mb-3">
          Usa el teléfono o el correo electrónico registrado en su cuenta (el correo evita
          confusiones si comparten número).
        </p>
        <form className="fidelizacion-staff-page__search" onSubmit={buscar}>
          <label className="visually-hidden" htmlFor="fidelizacion-telefono">
            Teléfono o correo del cliente
          </label>
          <input
            id="fidelizacion-telefono"
            className="form-control"
            type="text"
            maxLength={120}
            placeholder="Ej. 300 123 4567 o cliente@correo.com"
            value={telefono}
            onChange={(event) => setTelefono(event.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={consulta.isFetching}>
            <Search size={17} aria-hidden="true" />
            {consulta.isFetching ? 'Buscando…' : 'Buscar'}
          </button>
        </form>
        {errorFormulario && <div className="alert alert-danger mt-3 mb-0" role="alert">{errorFormulario}</div>}
        {consulta.error && (
          <div className="alert alert-warning mt-3 mb-0" role="alert">
            {esNoEncontrado
              ? 'No se encontró ningún cliente con ese teléfono o correo en esta barbería.'
              : 'No fue posible consultar las recompensas. Revisa la conexión e inténtalo de nuevo.'}
          </div>
        )}
      </section>

      {cliente && (
        <section className="fidelizacion-staff-page__panel p-3 p-lg-4" aria-live="polite">
          <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-3">
            <div>
              <span className="small text-surface-muted">Cliente</span>
              <h2 className="h5 fw-bold mb-1">{cliente.nombre} {cliente.apellido ?? ''}</h2>
              <p className="text-surface-muted mb-0">
                {[cliente.telefono, cliente.email].filter(Boolean).join(' · ') || telefonoBuscado}
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              {tarjetaActual && (
                <span className="badge text-bg-primary">
                  Tarjeta ciclo #{tarjetaActual.ciclo}: {tarjetaActual.insignias} / {metaTarjeta} sellos
                </span>
              )}
              {tarjetasCompletadas.length > 0 && (
                <span className="badge text-bg-secondary">
                  {tarjetasCompletadas.length} {tarjetasCompletadas.length === 1 ? 'tarjeta completada' : 'tarjetas completadas'}
                </span>
              )}
              <span className="badge text-bg-light">{recompensas.length} {recompensas.length === 1 ? 'recompensa' : 'recompensas'}</span>
            </div>
          </div>

          {tarjetaActual && (
            <div className="mb-3">
              <div
                className="progress"
                role="progressbar"
                aria-label="Progreso de tarjeta del cliente"
                aria-valuenow={tarjetaActual.insignias}
                aria-valuemin={0}
                aria-valuemax={metaTarjeta}
                style={{ height: '8px' }}
              >
                <div
                  className="progress-bar"
                  style={{
                    width: `${Math.min(100, Math.round((tarjetaActual.insignias / metaTarjeta) * 100))}%`,
                  }}
                />
              </div>
              <small className="text-surface-muted d-block mt-1">
                {tarjetaActual.faltan === 0
                  ? 'Ciclo completado'
                  : `Le faltan ${tarjetaActual.faltan} ${tarjetaActual.faltan === 1 ? 'sello' : 'sellos'} para completar el ciclo #${tarjetaActual.ciclo}`}
              </small>
            </div>
          )}

          {recompensas.length === 0 ? (
            <div className="fidelizacion-staff-page__empty">
              <Gift size={24} aria-hidden="true" />
              <p className="mb-0">Este cliente aún no tiene recompensas registradas.</p>
            </div>
          ) : (
            <div className="row g-3">
              {recompensas.map((recompensa) => (
                <article className="col-12 col-xl-6" key={recompensa.id}>
                  <div className="fidelizacion-staff-page__reward h-100">
                    <div className="fidelizacion-staff-page__reward-icon"><Gift size={19} /></div>
                    <div className="flex-grow-1">
                      <h3 className="h6 fw-bold mb-1">{recompensa.descripcion}</h3>
                      <p className="small text-surface-muted mb-2">
                        Ciclo #{recompensa.ciclo}
                        {recompensa.posicion ? ` · Sello #${recompensa.posicion}` : ''} · Emitida {fechaLegible(recompensa.emitidaEn)}
                        {recompensa.venceEn ? ` · Vence ${fechaLegible(recompensa.venceEn)}` : ''}
                      </p>
                      <span className={`badge fidelizacion-staff-page__status is-${recompensa.estado.toLowerCase()}`}>
                        {estadoLabel[recompensa.estado]}
                      </span>
                    </div>
                    {recompensa.estado === 'DISPONIBLE' && (
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        onClick={() => void confirmarCanje(recompensa)}
                        disabled={canjear.isPending}
                      >
                        <Check size={16} aria-hidden="true" />
                        Redimir
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
        </>
      )}
    </main>
  );
}
