import apiClient from '../../../shared/lib/http/axios';
import type { RecompensaFidelizacionDTO } from '../../reservas/api/reservas.dto';
import type {
  ClienteRecompensasDTO,
  ConfiguracionFidelizacionDTO,
} from './fidelizacion.dto';

/**
 * Contrato de gestión y canje de fidelización (HE-11).
 */
export const fidelizacionService = {
  async obtenerConfiguracion(): Promise<ConfiguracionFidelizacionDTO> {
    const response = await apiClient.get<ConfiguracionFidelizacionDTO>(
      '/fidelizacion/configuracion',
    );
    return response.data;
  },

  async guardarConfiguracion(
    dto: ConfiguracionFidelizacionDTO,
  ): Promise<ConfiguracionFidelizacionDTO> {
    const response = await apiClient.put<ConfiguracionFidelizacionDTO>(
      '/fidelizacion/configuracion',
      dto,
    );
    return response.data;
  },

  async buscarRecompensasPorTelefono(termino: string): Promise<ClienteRecompensasDTO> {
    const response = await apiClient.get<ClienteRecompensasDTO>('/fidelizacion/recompensas', {
      params: { termino },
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
