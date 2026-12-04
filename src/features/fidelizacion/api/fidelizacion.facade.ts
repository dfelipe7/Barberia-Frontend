import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ConfiguracionFidelizacionDTO } from './fidelizacion.dto';
import { fidelizacionService } from './fidelizacion.service';

const fidelizacionKeys = {
  configuracion: ['fidelizacion', 'configuracion'] as const,
  recompensas: (telefono: string) => ['fidelizacion', 'recompensas', telefono] as const,
};

export function useConfiguracionFidelizacion() {
  return useQuery({
    queryKey: fidelizacionKeys.configuracion,
    queryFn: () => fidelizacionService.obtenerConfiguracion(),
  });
}

export function useGuardarConfiguracionFidelizacion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: ConfiguracionFidelizacionDTO) =>
      fidelizacionService.guardarConfiguracion(dto),
    onSuccess: (data) => {
      queryClient.setQueryData(fidelizacionKeys.configuracion, data);
    },
  });
}

export function useRecompensasPorTelefono(telefono: string, enabled: boolean) {
  return useQuery({
    queryKey: fidelizacionKeys.recompensas(telefono),
    queryFn: () => fidelizacionService.buscarRecompensasPorTelefono(telefono),
    enabled: enabled && telefono.length > 0,
    retry: false,
  });
}

export function useCanjearRecompensa() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fidelizacionService.canjearRecompensa,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['fidelizacion', 'recompensas'] });
    },
  });
}
