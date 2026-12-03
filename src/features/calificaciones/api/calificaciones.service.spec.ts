import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../../../shared/lib/http/axios';
import { calificacionesService } from './calificaciones.service';
import type {
  CalificacionRegistradaDTO,
  EstadisticasBarberosDTO,
  EstadisticasGeneralesCalificacionesDTO,
  EstadisticasServiciosDTO,
  ListadoCalificacionesDTO,
  ValidacionInvitacionCalificacionDTO,
} from './calificaciones.dto';

vi.mock('../../../shared/lib/http/axios', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

describe('calificacionesService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('valida y registra una invitación con su token', async () => {
    const validacion = { valido: true } as ValidacionInvitacionCalificacionDTO;
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: validacion });

    await expect(calificacionesService.validarInvitacion('token-1')).resolves.toEqual(validacion);
    expect(apiClient.get).toHaveBeenCalledWith('/calificaciones/invitacion', {
      params: { token: 'token-1' },
    });

    const registro = { id: 8, estrellas: 5 } as CalificacionRegistradaDTO;
    const datos = { estrellas: 5, comentario: 'Excelente servicio' };
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: registro });

    await expect(calificacionesService.registrarInvitacion('token-1', datos)).resolves.toEqual(
      registro,
    );
    expect(apiClient.post).toHaveBeenCalledWith('/calificaciones/invitacion', datos, {
      params: { token: 'token-1' },
    });
  });

  it('lista calificaciones y consulta las estadísticas con los filtros recibidos', async () => {
    const filtro = { desde: '2026-12-01', hasta: '2026-12-31', pagina: 2 };
    const listado = {
      datos: [],
      paginacion: { pagina: 2, porPagina: 10, total: 0, totalPaginas: 0 },
    } as ListadoCalificacionesDTO;
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: listado });

    await expect(calificacionesService.listar(filtro)).resolves.toEqual(listado);
    expect(apiClient.get).toHaveBeenCalledWith('/calificaciones', { params: filtro });

    const filtroEstadisticas = { desde: '2026-12-01', hasta: '2026-12-31' };
    const generales = { totalValoraciones: 4 } as EstadisticasGeneralesCalificacionesDTO;
    const barberos = { datos: [] } as EstadisticasBarberosDTO;
    const servicios = { datos: [] } as EstadisticasServiciosDTO;

    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: generales });
    await expect(
      calificacionesService.obtenerEstadisticasGenerales(filtroEstadisticas),
    ).resolves.toEqual(generales);
    expect(apiClient.get).toHaveBeenCalledWith('/calificaciones/estadisticas', {
      params: filtroEstadisticas,
    });

    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: barberos });
    await expect(
      calificacionesService.obtenerEstadisticasBarberos(filtroEstadisticas),
    ).resolves.toEqual(barberos);
    expect(apiClient.get).toHaveBeenCalledWith('/calificaciones/estadisticas/barberos', {
      params: filtroEstadisticas,
    });

    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: servicios });
    await expect(
      calificacionesService.obtenerEstadisticasServicios(filtroEstadisticas),
    ).resolves.toEqual(servicios);
    expect(apiClient.get).toHaveBeenCalledWith('/calificaciones/estadisticas/servicios', {
      params: filtroEstadisticas,
    });
  });
});
