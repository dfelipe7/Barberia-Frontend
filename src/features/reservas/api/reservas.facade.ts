import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ActualizarPerfilClienteDTO,
  ActualizarReservaDTO,
  CrearReservaDTO,
  FiltroDisponibilidadReservaDTO,
  FiltroReservasAdministrativasDTO,
  VincularReservaInvitadoDTO,
} from './reservas.dto';
import { reservasKeys } from './reservas.keys';
import { clientesService, reservasService } from './reservas.service';
import { politicasReservaApi } from '../../negocio/services/politicasReservaApi';

export function usePoliticasPublicasReserva(enabled: boolean = true) {
  return useQuery({
    queryKey: ['configuracion', 'politicas', 'publicas'],
    queryFn: () => politicasReservaApi.obtenerPoliticasPublicas(),
    enabled,
    staleTime: 5 * 60_000,
  });
}

export function useDisponibilidadReserva(filtro?: FiltroDisponibilidadReservaDTO) {
  return useQuery({
    queryKey: reservasKeys.disponibilidad(filtro),
    queryFn: () => reservasService.obtenerDisponibilidad(filtro!),
    enabled: Boolean(filtro),
  });
}

export function useMisReservas(enabled: boolean = true) {
  const sesion = clientesService.obtenerSesion();
  return useQuery({
    queryKey: reservasKeys.misReservas(sesion?.id ?? sesion?.email),
    queryFn: reservasService.listarMisReservas,
    enabled: enabled && Boolean(sesion),
    staleTime: 0,
  });
}

export function useTarjetaFidelizacion(enabled: boolean = true) {
  const sesion = clientesService.obtenerSesion();
  return useQuery({
    queryKey: reservasKeys.tarjetaFidelizacion(sesion?.id),
    queryFn: () => {
      if (!sesion) {
        throw new Error('Se requiere una sesión de cliente para consultar la tarjeta.');
      }
      return clientesService.obtenerTarjetaFidelizacion(sesion.id);
    },
    enabled: enabled && Boolean(sesion?.id),
    staleTime: 30_000,
  });
}

export function useVincularReservaInvitado() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: VincularReservaInvitadoDTO) =>
      clientesService.vincularReservaInvitado(datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['clientes', 'fidelizacion'] });
      void queryClient.invalidateQueries({ queryKey: ['reservas', 'mis-reservas'] });
    },
  });
}

export function useDetalleReserva(id: number | null) {
  return useQuery({
    queryKey: reservasKeys.detalle(id),
    queryFn: () => reservasService.obtenerMiReserva(id!),
    enabled: id !== null,
  });
}

export function useCrearReserva() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (datos: CrearReservaDTO) => reservasService.crearReserva(datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reservasKeys.all });
    },
  });
}

export function useModificarMiReserva() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ActualizarReservaDTO }) =>
      reservasService.modificarMiReserva(id, datos),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reservasKeys.all }),
  });
}

export function useCancelarMiReserva() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => reservasService.cancelarMiReserva(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reservasKeys.all }),
  });
}

export function useAgendaBarbero(desde: string, hasta: string, enabled = true) {
  return useQuery({
    queryKey: reservasKeys.agendaBarbero(desde, hasta),
    queryFn: () => reservasService.obtenerAgendaSemanalBarbero(desde, hasta),
    enabled,
    staleTime: 30_000,
  });
}

export function useBuscarClientesAdministrativos(busqueda: string, enabled: boolean) {
  return useQuery({
    queryKey: reservasKeys.clientesAdministrativos(busqueda),
    queryFn: () => reservasService.buscarClientesAdministrativos(busqueda),
    enabled,
    staleTime: 30_000,
  });
}

export function useCrearReservaAdministrativa() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reservasService.crearReservaAdministrativa,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reservasKeys.all }),
  });
}

export function useModificarReservaInvitado() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, token, datos }: { id: number; token: string; datos: ActualizarReservaDTO }) =>
      reservasService.modificarReservaInvitado(id, token, datos),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reservasKeys.all }),
  });
}

export function useCancelarReservaInvitado() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, token }: { id: number; token: string }) =>
      reservasService.cancelarReservaInvitado(id, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reservasKeys.all }),
  });
}

export function useCompletarReserva() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => reservasService.completarReserva(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reservasKeys.all }),
  });
}

export function useMarcarReservaNoAsistida() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => reservasService.marcarReservaNoAsistida(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reservasKeys.all }),
  });
}

export function useReservasAdministrativas(filtro: FiltroReservasAdministrativasDTO, enabled = true) {
  return useQuery({
    queryKey: reservasKeys.listadoAdministrativo(filtro),
    queryFn: () => reservasService.listarReservasAdministrativas(filtro),
    enabled,
    staleTime: 15_000,
  });
}

export function useCancelarReservaAdministrativa() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => reservasService.cancelarReservaAdministrativa(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reservasKeys.all }),
  });
}


export function useDetalleReservaAdministrativa(id: number | null) {
  return useQuery({
    queryKey: reservasKeys.detalleAdministrativo(id),
    queryFn: () => reservasService.obtenerReservaAdministrativa(id!),
    enabled: id !== null,
  });
}

export function useModificarReservaAdministrativa() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: ActualizarReservaDTO }) =>
      reservasService.modificarReservaAdministrativa(id, datos),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: reservasKeys.all }),
  });
}

export function usePerfilCliente(enabled: boolean = true) {
  const sesion = clientesService.obtenerSesion();
  return useQuery({
    queryKey: reservasKeys.perfilCliente(sesion?.id ?? sesion?.email),
    queryFn: () => clientesService.obtenerPerfil(),
    enabled: enabled && Boolean(sesion),
    staleTime: 0,
  });
}

/**
 * Devuelve el `Barbero.id` de la sesión de cliente autenticada cuando
 * corresponde a un perfil de barbero activo en la sede actual.
 * No bloquea sesiones de solo personal para permitir reservas de terceros en modo invitado.
 */
export function useMiBarberoPropioId(): number | null {
  const { data: perfilCliente } = usePerfilCliente();
  return perfilCliente?.barberoIdPropio ?? null;
}

export function useActualizarPerfilCliente() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (datos: ActualizarPerfilClienteDTO) => clientesService.actualizarPerfil(datos),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['clientes', 'perfil'] });
    },
  });
}
