import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '../../../shared/lib/http/axios';
import { reportesService } from './reportes.service';
import type {
  ComisionesReporteDTO,
  IngresosReporteDTO,
  PagoComisionReporteDTO,
  ServiciosReporteDTO,
} from './reportes.dto';

vi.mock('../../../shared/lib/http/axios', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

describe('reportesService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('consulta ingresos, servicios y comisiones con sus filtros', async () => {
    const filtro = { desde: '2026-12-01', hasta: '2026-12-31', barberoId: 5 };
    const ingresos = { moneda: 'COP', totalIngresos: 120000 } as IngresosReporteDTO;
    const servicios = { moneda: 'COP', limite: 10, total: 0, servicios: [] } as ServiciosReporteDTO;
    const comisiones = {
      moneda: 'COP',
      desde: null,
      hasta: null,
      totalIngresos: 0,
      totalComisiones: 0,
      cajaNeta: 0,
      totalPagado: 0,
      totalPendiente: 0,
      porBarbero: [],
      pendientes: [],
    } as ComisionesReporteDTO;

    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: ingresos });
    await expect(reportesService.obtenerIngresos(filtro)).resolves.toEqual(ingresos);
    expect(apiClient.get).toHaveBeenCalledWith('/reportes/ingresos', { params: filtro });

    const filtroServicios = { ...filtro, limite: 10 };
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: servicios });
    await expect(reportesService.obtenerServicios(filtroServicios)).resolves.toEqual(servicios);
    expect(apiClient.get).toHaveBeenCalledWith('/reportes/servicios', { params: filtroServicios });

    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: comisiones });
    await expect(reportesService.obtenerComisiones(filtro)).resolves.toEqual(comisiones);
    expect(apiClient.get).toHaveBeenCalledWith('/reportes/comisiones', { params: filtro });
  });

  it('registra el pago de una comisión por reserva', async () => {
    const pago = {
      reservaId: 31,
      barberoId: 5,
      monto: 35000,
      pagadoEn: '2026-12-03',
    } as PagoComisionReporteDTO;
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: pago });

    await expect(reportesService.pagarComision(31)).resolves.toEqual(pago);
    expect(apiClient.post).toHaveBeenCalledWith('/reportes/comisiones/pagar', { reservaId: 31 });
  });
});
