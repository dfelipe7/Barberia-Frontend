import { useQuery } from '@tanstack/react-query';
import { obtenerNegocioSlugActivo } from '../../../shared/lib/http/axios';
import { calificacionesService } from './calificaciones.service';
import type {
  FiltroCalificacionesDTO,
  FiltroEstadisticasCalificacionesDTO,
} from './calificaciones.dto';

const slugActual = () => obtenerNegocioSlugActivo() ?? 'sin-negocio';
const claves = {
  listado: (slug: string, filtro: FiltroCalificacionesDTO) =>
    ['calificaciones', slug, 'listado', filtro] as const,
  general: (slug: string, filtro: FiltroEstadisticasCalificacionesDTO) =>
    ['calificaciones', slug, 'estadisticas', 'general', filtro] as const,
  barberos: (slug: string, filtro: FiltroEstadisticasCalificacionesDTO) =>
    ['calificaciones', slug, 'estadisticas', 'barberos', filtro] as const,
  servicios: (slug: string, filtro: FiltroEstadisticasCalificacionesDTO) =>
    ['calificaciones', slug, 'estadisticas', 'servicios', filtro] as const,
};

export function useListadoCalificaciones(filtro: FiltroCalificacionesDTO, enabled = true) {
  const slug = slugActual();
  return useQuery({
    queryKey: claves.listado(slug, filtro),
    queryFn: () => calificacionesService.listar(filtro),
    enabled,
    staleTime: 30_000,
  });
}

export function useEstadisticasGeneralesCalificaciones(
  filtro: FiltroEstadisticasCalificacionesDTO,
  enabled = true,
) {
  const slug = slugActual();
  return useQuery({
    queryKey: claves.general(slug, filtro),
    queryFn: () => calificacionesService.obtenerEstadisticasGenerales(filtro),
    enabled,
    staleTime: 30_000,
  });
}

export function useEstadisticasCalificacionesBarberos(
  filtro: FiltroEstadisticasCalificacionesDTO,
  enabled = true,
) {
  const slug = slugActual();
  return useQuery({
    queryKey: claves.barberos(slug, filtro),
    queryFn: () => calificacionesService.obtenerEstadisticasBarberos(filtro),
    enabled,
    staleTime: 30_000,
  });
}

export function useEstadisticasCalificacionesServicios(
  filtro: FiltroEstadisticasCalificacionesDTO,
  enabled = true,
) {
  const slug = slugActual();
  return useQuery({
    queryKey: claves.servicios(slug, filtro),
    queryFn: () => calificacionesService.obtenerEstadisticasServicios(filtro),
    enabled,
    staleTime: 30_000,
  });
}
