import apiClient from '../../../shared/lib/http/axios';
import type { PoliticasReserva } from '../types/politicasReserva.types';

export interface PoliticasPublicasReserva {
  reservaCancelacionAntelacionMinutos: number;
}

export const politicasReservaApi = {
  /**
   * Obtiene la política pública de antelación mínima de cancelación.
   */
  async obtenerPoliticasPublicas(): Promise<PoliticasPublicasReserva> {
    const response = await apiClient.get<PoliticasPublicasReserva>('/configuracion/politicas/publicas');
    return response.data;
  },

  /**
   * Obtiene las políticas operativas de la barbería activa.
   */
  async obtenerPoliticas(): Promise<PoliticasReserva> {
    const response = await apiClient.get<PoliticasReserva>('/configuracion/politicas');
    return response.data;
  },

  /**
   * Actualiza las políticas operativas de la barbería activa.
   */
  async actualizarPoliticas(dto: PoliticasReserva): Promise<PoliticasReserva> {
    const response = await apiClient.put<PoliticasReserva>('/configuracion/politicas', dto);
    return response.data;
  },
};
