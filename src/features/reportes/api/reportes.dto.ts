export interface FiltroReportesDTO {
  desde?: string;
  hasta?: string;
  barberoId?: number;
}

export interface FiltroServiciosReporteDTO extends FiltroReportesDTO {
  limite?: number;
}

export interface IngresoBarberoReporteDTO {
  barberoId: number;
  nombre: string;
  ingresos: number;
  reservas: number;
}

export interface IngresosReporteDTO {
  moneda: string;
  desde: string | null;
  hasta: string | null;
  totalIngresos: number;
  totalReservas: number;
  porBarbero: IngresoBarberoReporteDTO[];
}

export interface ServicioCompletadoReporteDTO {
  reservaId: number;
  fecha: string;
  horaInicio: string;
  servicio: string;
  barberoId: number;
  barbero: string;
  precio: number;
  estadoComision: 'PAGADA' | 'PENDIENTE';
}

export interface ServiciosReporteDTO {
  moneda: string;
  limite: number;
  total: number;
  servicios: ServicioCompletadoReporteDTO[];
}

export interface ComisionBarberoReporteDTO {
  barberoId: number;
  nombre: string;
  porcentaje: number;
  ingresos: number;
  comision: number;
  pagado: number;
  pendiente: number;
  reservas: number;
}

export interface ComisionPendienteReporteDTO {
  reservaId: number;
  fecha: string;
  barberoId: number;
  barbero: string;
  monto: number;
}

export interface ComisionesReporteDTO {
  moneda: string;
  desde: string | null;
  hasta: string | null;
  totalIngresos: number;
  totalComisiones: number;
  cajaNeta: number;
  totalPagado: number;
  totalPendiente: number;
  porBarbero: ComisionBarberoReporteDTO[];
  pendientes: ComisionPendienteReporteDTO[];
}

export interface PagoComisionReporteDTO {
  reservaId: number;
  barberoId: number;
  monto: number;
  pagadoEn: string;
}
