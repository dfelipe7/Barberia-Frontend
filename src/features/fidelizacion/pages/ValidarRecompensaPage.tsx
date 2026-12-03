import { useState, type FormEvent } from 'react';
import { Check, Gift, Search } from 'lucide-react';
import BackLink from '../../../shared/ui/BackLink';
import { useConfirm } from '../../../shared/contexts/ConfirmContext';
import { useToastContext } from '../../../shared/ui/ToastContext';
import type { RecompensaFidelizacionDTO } from '../../reservas/api/reservas.dto';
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
  const [telefono, setTelefono] = useState('');
  const [telefonoBuscado, setTelefonoBuscado] = useState('');
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const consulta = useRecompensasPorTelefono(telefonoBuscado, Boolean(telefonoBuscado));
  const canjear = useCanjearRecompensa();
  const confirmar = useConfirm();
  const { showToast } = useToastContext();

  const buscar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const numero = telefono.trim();
    const soloDigitos = numero.replace(/\D/g, '');
    setErrorFormulario(null);
    if (soloDigitos.length < 7 || soloDigitos.length > 15) {
      setErrorFormulario('Ingresa un teléfono válido para buscar al cliente.');
      return;
    }
    setTelefonoBuscado(numero);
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
  const recompensas = consulta.data?.recompensas ?? [];

  return (
    <main className="fidelizacion-staff-page container-fluid py-4 px-3 px-lg-4">
      <header className="fidelizacion-staff-page__hero mb-4">
        <div>
          <span className="badge bg-primary-subtle text-primary mb-2">PROGRAMA DE BENEFICIOS</span>
          <h1 className="h2 fw-bold mb-2">Validar recompensa</h1>
          <p className="text-surface-muted mb-0">
            Busca al cliente, confirma que el beneficio esté disponible y registra su redención.
          </p>
        </div>
        <BackLink to="/dashboard">Volver al panel</BackLink>
      </header>

      <section className="fidelizacion-staff-page__panel p-3 p-lg-4 mb-4" aria-labelledby="buscar-recompensa-titulo">
        <h2 id="buscar-recompensa-titulo" className="h5 fw-bold mb-1">Buscar cliente</h2>
        <p className="text-surface-muted mb-3">Usa el teléfono registrado en su cuenta.</p>
        <form className="fidelizacion-staff-page__search" onSubmit={buscar}>
          <label className="visually-hidden" htmlFor="fidelizacion-telefono">Teléfono del cliente</label>
          <input
            id="fidelizacion-telefono"
            className="form-control"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={20}
            placeholder="Ej. 300 123 4567"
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
            No fue posible consultar las recompensas. Revisa la conexión e inténtalo de nuevo.
          </div>
        )}
      </section>

      {cliente && (
        <section className="fidelizacion-staff-page__panel p-3 p-lg-4" aria-live="polite">
          <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-3">
            <div>
              <span className="small text-surface-muted">Cliente</span>
              <h2 className="h5 fw-bold mb-1">{cliente.nombre} {cliente.apellido ?? ''}</h2>
              <p className="text-surface-muted mb-0">{cliente.telefono || telefonoBuscado}</p>
            </div>
            <span className="badge text-bg-light">{recompensas.length} {recompensas.length === 1 ? 'recompensa' : 'recompensas'}</span>
          </div>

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
                        Emitida {fechaLegible(recompensa.emitidaEn)}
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
    </main>
  );
}
