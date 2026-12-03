export interface FiltroCalificacionesDTO {
  barberoId?: number;
  servicioId?: number;
  reservaId?: number;
  estrellas?: number;
  desde?: string;
  hasta?: string;
  pagina?: number;
  porPagina?: number;
  ordenarPor?: 'creadoEn' | 'estrellas';
  orden?: 'asc' | 'desc';
}

export interface FiltroEstadisticasCalificacionesDTO {
  desde?: string;
  hasta?: string;
}

export interface DistribucionEstrellasDTO {
  estrellas1: number;
  estrellas2: number;
  estrellas3: number;
  estrellas4: number;
  estrellas5: number;
}

export interface ReservaCalificableDTO {
  fecha: string;
  horaInicio: string;
  servicio: string;
  barbero: string;
  negocio: string;
}

export interface ValidacionInvitacionCalificacionDTO {
  valido: boolean;
  reserva: ReservaCalificableDTO;
  expiraEn: string;
  estrellasMaximas: number;
}

export interface RegistrarCalificacionDTO {
  estrellas: number;
  comentario?: string;
}

export interface CalificacionRegistradaDTO {
  id: number;
  reservaId: number;
  estrellas: number;
  comentario: string | null;
  creadoEn: string;
}

export interface CalificacionAdministrativaDTO {
  id: number;
  reservaId: number;
  estrellas: number;
  comentario: string | null;
  creadoEn: string;
  cliente: { id: number; nombre: string; apellido: string | null };
  barbero: { id: number; nombre: string; apellido: string | null };
  servicio: { id: number; nombre: string };
  reserva: { fecha: string; horaInicio: string };
}

export interface PaginacionCalificacionesDTO {
  pagina: number;
  porPagina: number;
  total: number;
  totalPaginas: number;
}

export interface ListadoCalificacionesDTO {
  datos: CalificacionAdministrativaDTO[];
  paginacion: PaginacionCalificacionesDTO;
}

export interface EstadisticasGeneralesCalificacionesDTO {
  promedio: number | null;
  totalValoraciones: number;
  distribucion: DistribucionEstrellasDTO;
  reservasCompletadas: number;
  reservasCalificadas: number;
  reservasPendientes: number;
  participacionClientes: number;
}

export interface EstadisticaBarberoDTO {
  barberoId: number;
  nombre: string;
  apellido: string | null;
  promedio: number | null;
  totalValoraciones: number;
  distribucion: DistribucionEstrellasDTO;
}

export interface EstadisticasBarberosDTO {
  datos: EstadisticaBarberoDTO[];
}

export interface EstadisticaServicioDTO {
  servicioId: number;
  nombre: string;
  promedio: number | null;
  totalValoraciones: number;
  distribucion: DistribucionEstrellasDTO;
}

export interface EstadisticasServiciosDTO {
  datos: EstadisticaServicioDTO[];
}
