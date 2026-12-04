import apiClient from '../../../shared/lib/http/axios';
import type {
  ActualizarDescuentoDTO,
  CrearDescuentoDTO,
  DescuentoRespuestaDTO,
  DescuentosBatchDTO,
  EvaluarDescuentosBatchDTO,
  ListaDescuentosDTO,
} from './descuentos.dto';

export const descuentosService = {
  async listar(): Promise<ListaDescuentosDTO> {
    const response = await apiClient.get<ListaDescuentosDTO>('/descuentos');
    return response.data;
  },

  async crear(datos: CrearDescuentoDTO): Promise<DescuentoRespuestaDTO> {
    const response = await apiClient.post<DescuentoRespuestaDTO>('/descuentos', datos);
    return response.data;
  },

  async actualizar(
    id: number,
    datos: ActualizarDescuentoDTO
  ): Promise<DescuentoRespuestaDTO> {
    const response = await apiClient.patch<DescuentoRespuestaDTO>(`/descuentos/${id}`, datos);
    return response.data;
  },

  async cambiarEstado(id: number, activo: boolean): Promise<DescuentoRespuestaDTO> {
    const response = await apiClient.patch<DescuentoRespuestaDTO>(
      `/descuentos/${id}/estado`,
      { activo }
    );
    return response.data;
  },

  async evaluarAplicables(datos: EvaluarDescuentosBatchDTO): Promise<DescuentosBatchDTO> {
    const response = await apiClient.post<DescuentosBatchDTO>('/descuentos/aplicables', datos);
    return response.data;
  },
};
