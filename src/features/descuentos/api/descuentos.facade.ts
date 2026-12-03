import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { descuentosService } from './descuentos.service';
import type {
  ActualizarDescuentoDTO,
  CrearDescuentoDTO,
  EvaluarDescuentosBatchDTO,
} from './descuentos.dto';

const descuentosKeys = {
  all: ['descuentos'] as const,
  aplicables: (filtro: EvaluarDescuentosBatchDTO) =>
    ['descuentos', 'aplicables', filtro] as const,
};

export function useDescuentosGestion() {
  return useQuery({
    queryKey: descuentosKeys.all,
    queryFn: () => descuentosService.listar(),
    staleTime: 30_000,
  });
}

export function useCrearDescuento() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: CrearDescuentoDTO) => descuentosService.crear(datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: descuentosKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['descuentos', 'aplicables'] });
    },
  });
}

export function useActualizarDescuento() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ActualizarDescuentoDTO }) =>
      descuentosService.actualizar(id, datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: descuentosKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['descuentos', 'aplicables'] });
    },
  });
}

export function useCambiarEstadoDescuento() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, activo }: { id: number; activo: boolean }) =>
      descuentosService.cambiarEstado(id, activo),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: descuentosKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['descuentos', 'aplicables'] });
    },
  });
}

export function useEvaluarDescuentosBatch(
  filtro: EvaluarDescuentosBatchDTO,
  habilitado = true
) {
  const tieneElementos = Boolean(filtro.productoIds?.length || filtro.servicioIds?.length);
  return useQuery({
    queryKey: descuentosKeys.aplicables(filtro),
    queryFn: () => descuentosService.evaluarAplicables(filtro),
    enabled: habilitado && tieneElementos,
    staleTime: 30_000,
  });
}
