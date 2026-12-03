import apiClient from '../../../shared/lib/http/axios';
import type {
  CalificacionRegistradaDTO,
  EstadisticasBarberosDTO,
  EstadisticasGeneralesCalificacionesDTO,
  EstadisticasServiciosDTO,
  FiltroCalificacionesDTO,
  FiltroEstadisticasCalificacionesDTO,
  ListadoCalificacionesDTO,
  RegistrarCalificacionDTO,
  ValidacionInvitacionCalificacionDTO,
} from './calificaciones.dto';

export const calificacionesService = {
  async validarInvitacion(token: string): Promise<ValidacionInvitacionCalificacionDTO> {
    const response = await apiClient.get<ValidacionInvitacionCalificacionDTO>(
      '/calificaciones/invitacion',
      { params: { token } },
    );
    return response.data;
  },

  async registrarInvitacion(
    token: string,
    datos: RegistrarCalificacionDTO,
  ): Promise<CalificacionRegistradaDTO> {
    const response = await apiClient.post<CalificacionRegistradaDTO>(
      '/calificaciones/invitacion',
      datos,
      { params: { token } },
    );
    return response.data;
  },

  async listar(filtro: FiltroCalificacionesDTO): Promise<ListadoCalificacionesDTO> {
    const response = await apiClient.get<ListadoCalificacionesDTO>('/calificaciones', {
      params: filtro,
    });
    return response.data;
  },

  async obtenerEstadisticasGenerales(
    filtro: FiltroEstadisticasCalificacionesDTO,
  ): Promise<EstadisticasGeneralesCalificacionesDTO> {
    const response = await apiClient.get<EstadisticasGeneralesCalificacionesDTO>(
      '/calificaciones/estadisticas',
      { params: filtro },
    );
    return response.data;
  },

  async obtenerEstadisticasBarberos(
    filtro: FiltroEstadisticasCalificacionesDTO,
  ): Promise<EstadisticasBarberosDTO> {
    const response = await apiClient.get<EstadisticasBarberosDTO>(
      '/calificaciones/estadisticas/barberos',
      { params: filtro },
    );
    return response.data;
  },

  async obtenerEstadisticasServicios(
    filtro: FiltroEstadisticasCalificacionesDTO,
  ): Promise<EstadisticasServiciosDTO> {
    const response = await apiClient.get<EstadisticasServiciosDTO>(
      '/calificaciones/estadisticas/servicios',
      { params: filtro },
    );
    return response.data;
  },
};
