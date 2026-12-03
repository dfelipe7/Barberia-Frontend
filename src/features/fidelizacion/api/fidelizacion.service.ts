import apiClient from '../../../shared/lib/http/axios';
import type { RecompensaFidelizacionDTO } from '../../reservas/api/reservas.dto';
import type { ClienteRecompensasDTO } from './fidelizacion.dto';

/**
 * Contrato esperado para HE-11-HU-05. El backend debe restringir las acciones
 * al personal autorizado y al negocio activo.
 */
export const fidelizacionService = {
  async buscarRecompensasPorTelefono(telefono: string): Promise<ClienteRecompensasDTO> {
    const response = await apiClient.get<ClienteRecompensasDTO>('/fidelizacion/recompensas', {
      params: { telefono },
    });
    return response.data;
  },

  async canjearRecompensa(recompensaId: number): Promise<RecompensaFidelizacionDTO> {
    const response = await apiClient.patch<RecompensaFidelizacionDTO>(
      `/fidelizacion/recompensas/${recompensaId}/canjear`,
    );
    return response.data;
  },
};
