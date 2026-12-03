import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { obtenerNegocioSlugActivo } from '../../../shared/lib/http/axios';
import { reportesService } from './reportes.service';
import type {
  FiltroReportesDTO,
  FiltroServiciosReporteDTO,
} from './reportes.dto';

const slugActual = () => obtenerNegocioSlugActivo() || 'sin-negocio';
const reportesKeys = {
  ingresos: (slug: string, filtro: FiltroReportesDTO) =>
    ['reportes', slug, 'ingresos', filtro] as const,
  servicios: (slug: string, filtro: FiltroServiciosReporteDTO) =>
    ['reportes', slug, 'servicios', filtro] as const,
  comisiones: (slug: string, filtro: FiltroReportesDTO) =>
    ['reportes', slug, 'comisiones', filtro] as const,
  todos: (slug: string) => ['reportes', slug] as const,
};

export function useIngresosReporte(filtro: FiltroReportesDTO, habilitado: boolean) {
  const slug = slugActual();
  return useQuery({
    queryKey: reportesKeys.ingresos(slug, filtro),
    queryFn: () => reportesService.obtenerIngresos(filtro),
    enabled: habilitado,
    staleTime: 30_000,
  });
}

export function useServiciosReporte(
  filtro: FiltroServiciosReporteDTO,
  habilitado = true
) {
  const slug = slugActual();
  return useQuery({
    queryKey: reportesKeys.servicios(slug, filtro),
    queryFn: () => reportesService.obtenerServicios(filtro),
    enabled: habilitado,
    staleTime: 30_000,
  });
}

export function useComisionesReporte(filtro: FiltroReportesDTO, habilitado: boolean) {
  const slug = slugActual();
  return useQuery({
    queryKey: reportesKeys.comisiones(slug, filtro),
    queryFn: () => reportesService.obtenerComisiones(filtro),
    enabled: habilitado,
    staleTime: 30_000,
  });
}

export function usePagarComisionReporte() {
  const queryClient = useQueryClient();
  const slug = slugActual();
  return useMutation({
    mutationFn: (reservaId: number) => reportesService.pagarComision(reservaId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reportesKeys.todos(slug) });
    },
  });
}
