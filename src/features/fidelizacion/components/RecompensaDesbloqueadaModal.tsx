import React from 'react';
import { Check, Gift, Sparkles } from 'lucide-react';
import Modal from '../../../shared/ui/Modal';
import { useCanjearRecompensa } from '../api/fidelizacion.facade';
import type { RecompensaFidelizacionDTO } from '../../reservas/api/reservas.dto';
import { useToastContext } from '../../../shared/ui/ToastContext';
import { mapApiError } from '../../../shared/lib/mapApiError';

interface RecompensaDesbloqueadaModalProps {
  recompensa: RecompensaFidelizacionDTO | null;
  clienteNombre?: string | null;
  onClose: () => void;
}

export const RecompensaDesbloqueadaModal: React.FC<RecompensaDesbloqueadaModalProps> = ({
  recompensa,
  clienteNombre,
  onClose,
}) => {
  const canjearMutation = useCanjearRecompensa();
  const { showToast } = useToastContext();

  if (!recompensa) return null;

  const handleCanjearAhora = async () => {
    try {
      await canjearMutation.mutateAsync(recompensa.id);
      showToast('success', `Recompensa "${recompensa.descripcion}" canjeada al instante.`);
      onClose();
    } catch (err) {
      showToast('danger', mapApiError(err));
    }
  };

  return (
    <Modal
      isOpen={Boolean(recompensa)}
      onClose={onClose}
      title="¡Premio desbloqueado!"
      size="md"
    >
      <div className="px-4 pb-4 pt-2 d-flex flex-column gap-4">
        <div
          className="rounded-4 p-4 text-center border"
          style={{
            background:
              'linear-gradient(135deg, rgba(16, 185, 129, 0.10) 0%, rgba(16, 185, 129, 0.03) 100%)',
            borderColor: 'rgba(16, 185, 129, 0.25)',
          }}
        >
          <div
            className="mx-auto mb-3 d-inline-flex align-items-center justify-content-center rounded-circle bg-primary text-white shadow-sm"
            style={{ width: '56px', height: '56px' }}
          >
            <Gift size={26} aria-hidden="true" />
          </div>

          <div className="mb-2">
            <span className="badge rounded-pill text-bg-light border px-3 py-1 fw-semibold">
              <Sparkles size={12} className="me-1" aria-hidden="true" />
              Ciclo #{recompensa.ciclo}
              {recompensa.posicion ? ` · Sello #${recompensa.posicion}` : ''}
            </span>
          </div>

          <p className="text-muted small mb-1">
            {clienteNombre ? `${clienteNombre} alcanzó este premio` : 'El cliente alcanzó este premio'}
          </p>

          <h3 className="h4 fw-bold text-primary mb-0">{recompensa.descripcion}</h3>
        </div>

        <p className="small text-muted text-center mb-0 px-2">
          Si prefiere reclamarlo otro día, guárdalo para después: quedará{' '}
          <strong>Disponible</strong> en su cuenta sin bloquear sus próximos sellos.
        </p>

        <div className="d-flex flex-column flex-sm-row justify-content-end gap-2 pt-1">
          <button
            type="button"
            className="btn btn-outline-secondary px-3"
            onClick={onClose}
            disabled={canjearMutation.isPending}
          >
            Guardar para después
          </button>
          <button
            type="button"
            className="btn btn-primary d-inline-flex align-items-center justify-content-center gap-2 px-4"
            onClick={() => void handleCanjearAhora()}
            disabled={canjearMutation.isPending}
          >
            <Check size={16} aria-hidden="true" />
            {canjearMutation.isPending ? 'Canjeando...' : 'Canjear ahora'}
          </button>
        </div>
      </div>
    </Modal>
  );
};
