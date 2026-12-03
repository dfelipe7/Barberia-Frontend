import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../../../shared/lib/http/axios';
import { descuentosService } from './descuentos.service';
import type {
  DescuentoRespuestaDTO,
  DescuentosBatchDTO,
  ListaDescuentosDTO,
} from './descuentos.dto';

vi.mock('../../../shared/lib/http/axios', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}));

describe('descuentosService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('lista descuentos y sus configuraciones', async () => {
    const lista = { mensaje: 'OK', descuentos: [], total: 0 } as ListaDescuentosDTO;
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: lista });

    await expect(descuentosService.listar()).resolves.toEqual(lista);
    expect(apiClient.get).toHaveBeenCalledWith('/descuentos');
  });

  it('crea, edita y cambia el estado de un descuento', async () => {
    const respuesta = { mensaje: 'Guardado' } as DescuentoRespuestaDTO;
    const nuevo = {
      tipo: 'SERVICIO' as const,
      elementoId: 4,
      porcentaje: 15,
      diasSemana: ['MONDAY' as const],
    };
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: respuesta });

    await expect(descuentosService.crear(nuevo)).resolves.toEqual(respuesta);
    expect(apiClient.post).toHaveBeenCalledWith('/descuentos', nuevo);

    const cambios = { porcentaje: 20 };
    vi.mocked(apiClient.patch).mockResolvedValueOnce({ data: respuesta });
    await expect(descuentosService.actualizar(4, cambios)).resolves.toEqual(respuesta);
    expect(apiClient.patch).toHaveBeenCalledWith('/descuentos/4', cambios);

    vi.mocked(apiClient.patch).mockResolvedValueOnce({ data: respuesta });
    await expect(descuentosService.cambiarEstado(4, false)).resolves.toEqual(respuesta);
    expect(apiClient.patch).toHaveBeenCalledWith('/descuentos/4/estado', { activo: false });
  });

  it('evalúa descuentos aplicables según los elementos y la fecha', async () => {
    const datos = { servicioIds: [4, 5], fecha: '2026-12-03' };
    const evaluacion = { productos: [], servicios: [] } as DescuentosBatchDTO;
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: evaluacion });

    await expect(descuentosService.evaluarAplicables(datos)).resolves.toEqual(evaluacion);
    expect(apiClient.post).toHaveBeenCalledWith('/descuentos/aplicables', datos);
  });
});
