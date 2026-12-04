import type {
  HitoFidelizacionDTO,
  RecompensaFidelizacionDTO,
  TarjetaActualFidelizacionDTO,
  TarjetaCompletadaFidelizacionDTO,
} from '../../reservas/api/reservas.dto';

export interface ClienteRecompensasDTO {
  cliente: {
    id: number;
    nombre: string;
    apellido?: string | null;
    telefono?: string | null;
    email?: string | null;
  };
  meta?: number;
  tarjetaActual?: TarjetaActualFidelizacionDTO;
  tarjetasCompletadas?: TarjetaCompletadaFidelizacionDTO[];
  recompensas: RecompensaFidelizacionDTO[];
}

export interface ConfiguracionFidelizacionDTO {
  meta: number;
  hitos: HitoFidelizacionDTO[];
}
