import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fidelizacionService } from './fidelizacion.service';

const fidelizacionKeys = {
  recompensas: (telefono: string) => ['fidelizacion', 'recompensas', telefono] as const,
};

export function useRecompensasPorTelefono(telefono: string, enabled: boolean) {
  return useQuery({
    queryKey: fidelizacionKeys.recompensas(telefono),
    queryFn: () => fidelizacionService.buscarRecompensasPorTelefono(telefono),
    enabled: enabled && telefono.length > 0,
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
