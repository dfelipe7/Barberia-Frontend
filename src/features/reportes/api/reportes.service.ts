import apiClient from '../../../shared/lib/http/axios';
import type {
  ComisionesReporteDTO,
  FiltroReportesDTO,
  FiltroServiciosReporteDTO,
  IngresosReporteDTO,
  PagoComisionReporteDTO,
  ServiciosReporteDTO,
} from './reportes.dto';

export const reportesService = {
  async obtenerIngresos(filtro: FiltroReportesDTO): Promise<IngresosReporteDTO> {
    const response = await apiClient.get<IngresosReporteDTO>('/reportes/ingresos', {
      params: filtro,
    });
    return response.data;
  },

  async obtenerServicios(
    filtro: FiltroServiciosReporteDTO
  ): Promise<ServiciosReporteDTO> {
    const response = await apiClient.get<ServiciosReporteDTO>('/reportes/servicios', {
      params: filtro,
    });
    return response.data;
  },

  async obtenerComisiones(filtro: FiltroReportesDTO): Promise<ComisionesReporteDTO> {
    const response = await apiClient.get<ComisionesReporteDTO>('/reportes/comisiones', {
      params: filtro,
    });
    return response.data;
  },

  async pagarComision(reservaId: number): Promise<PagoComisionReporteDTO> {
    const response = await apiClient.post<PagoComisionReporteDTO>(
      '/reportes/comisiones/pagar',
      { reservaId }
    );
    return response.data;
  },
};
