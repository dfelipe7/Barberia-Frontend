import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../../../shared/lib/http/axios';
import { fidelizacionService } from './fidelizacion.service';
import type { RecompensaFidelizacionDTO } from '../../reservas/api/reservas.dto';
import type { ClienteRecompensasDTO } from './fidelizacion.dto';

vi.mock('../../../shared/lib/http/axios', () => ({
  default: { get: vi.fn(), patch: vi.fn() },
}));

describe('fidelizacionService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('busca recompensas asociadas a un teléfono', async () => {
    const resultado = {
      cliente: { id: 3, nombre: 'Ana' },
      recompensas: [],
    } as ClienteRecompensasDTO;
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: resultado });

    await expect(fidelizacionService.buscarRecompensasPorTelefono('3001234567')).resolves.toEqual(
      resultado,
    );
    expect(apiClient.get).toHaveBeenCalledWith('/fidelizacion/recompensas', {
      params: { telefono: '3001234567' },
    });
  });

  it('canjea la recompensa seleccionada', async () => {
    const recompensa = { id: 9, estado: 'CANJEADA' } as RecompensaFidelizacionDTO;
    vi.mocked(apiClient.patch).mockResolvedValueOnce({ data: recompensa });

    await expect(fidelizacionService.canjearRecompensa(9)).resolves.toEqual(recompensa);
    expect(apiClient.patch).toHaveBeenCalledWith('/fidelizacion/recompensas/9/canjear');
  });
});
