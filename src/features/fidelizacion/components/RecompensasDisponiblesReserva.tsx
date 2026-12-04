import React from 'react';
import { Check, Gift } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useCanjearRecompensa } from '../api/fidelizacion.facade';
import type { RecompensaFidelizacionDTO } from '../../reservas/api/reservas.dto';
import { useConfirm } from '../../../shared/contexts/ConfirmContext';
import { useToastContext } from '../../../shared/ui/ToastContext';
import { mapApiError } from '../../../shared/lib/mapApiError';

interface RecompensasDisponiblesReservaProps {
  recompensas?: RecompensaFidelizacionDTO[];
  onCanjeada?: () => void;
}

export const RecompensasDisponiblesReserva: React.FC<RecompensasDisponiblesReservaProps> = ({
  recompensas,
  onCanjeada,
}) => {
  const canjearMutation = useCanjearRecompensa();
  const confirmar = useConfirm();
  const queryClient = useQueryClient();
  const { showToast } = useToastContext();

  const disponibles = (recompensas ?? []).filter((r) => r.estado === 'DISPONIBLE');
  if (disponibles.length === 0) return null;

  const handleRedimir = async (recompensa: RecompensaFidelizacionDTO) => {
    const aceptado = await confirmar({
      title: 'Confirmar redención',
      message: `Se marcará “${recompensa.descripcion}” como utilizada. Esta acción no se puede revertir.`,
      confirmLabel: 'Redimir ahora',
      cancelLabel: 'Volver',
      variant: 'warning',
    });
    if (!aceptado) return;

    try {
      await canjearMutation.mutateAsync(recompensa.id);
      showToast('success', `Recompensa "${recompensa.descripcion}" redimida.`);
      await queryClient.invalidateQueries({ queryKey: ['reservas'] });
      onCanjeada?.();
    } catch (err) {
      showToast('danger', mapApiError(err));
    }
  };

  return (
    <div
      className="rounded-3 border p-3 my-3"
      style={{
        background: 'rgba(16, 185, 129, 0.08)',
        borderColor: 'rgba(16, 185, 129, 0.28)',
      }}
    >
      <div className="d-flex align-items-center gap-2 mb-2 fw-bold small text-success">
        <Gift size={16} aria-hidden="true" />
        <span>
          {disponibles.length === 1
            ? 'Tiene 1 premio disponible por reclamar'
            : `Tiene ${disponibles.length} premios disponibles por reclamar`}
        </span>
      </div>

      <div className="d-flex flex-column gap-2">
        {disponibles.map((item) => (
          <div
            key={item.id}
            className="d-flex align-items-center justify-content-between gap-2 rounded-2 bg-body p-2 border"
          >
            <div className="min-w-0">
              <div className="fw-semibold small text-truncate">{item.descripcion}</div>
              <div className="text-muted" style={{ fontSize: '0.74rem' }}>
                Ciclo #{item.ciclo}
                {item.posicion ? ` · Sello #${item.posicion}` : ''}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-outline-primary btn-sm flex-shrink-0 d-inline-flex align-items-center gap-1"
              onClick={() => void handleRedimir(item)}
              disabled={canjearMutation.isPending}
            >
              <Check size={14} aria-hidden="true" />
              Redimir
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
