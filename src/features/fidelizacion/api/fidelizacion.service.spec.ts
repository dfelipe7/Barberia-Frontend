import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../../../shared/lib/http/axios';
import { fidelizacionService } from './fidelizacion.service';

vi.mock('../../../shared/lib/http/axios', () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('fidelizacionService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('obtiene y guarda la configuración de tarjeta y premios', async () => {
    const config = { meta: 10, hitos: [{ posicion: 3, descripcion: 'Bebida' }] };
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: config });
    vi.mocked(apiClient.put).mockResolvedValueOnce({ data: config });

    await expect(fidelizacionService.obtenerConfiguracion()).resolves.toEqual(config);
    expect(apiClient.get).toHaveBeenCalledWith('/fidelizacion/configuracion');

    await expect(fidelizacionService.guardarConfiguracion(config)).resolves.toEqual(config);
    expect(apiClient.put).toHaveBeenCalledWith('/fidelizacion/configuracion', config);
  });

  it('busca recompensas por término (teléfono o correo) y canjea recompensa', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({
      data: { cliente: { id: 1, nombre: 'Felipe', email: 'a@b.com' }, recompensas: [] },
    });
    vi.mocked(apiClient.patch).mockResolvedValueOnce({
      data: { id: 9, estado: 'CANJEADA' },
    });

    await fidelizacionService.buscarRecompensasPorTelefono('a@b.com');
    expect(apiClient.get).toHaveBeenCalledWith('/fidelizacion/recompensas', {
      params: { termino: 'a@b.com' },
    });

    await expect(fidelizacionService.canjearRecompensa(9)).resolves.toEqual({
      id: 9,
      estado: 'CANJEADA',
    });
    expect(apiClient.patch).toHaveBeenCalledWith('/fidelizacion/recompensas/9/canjear');
  });
});
