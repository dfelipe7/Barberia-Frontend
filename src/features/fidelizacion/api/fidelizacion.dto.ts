import type { RecompensaFidelizacionDTO } from '../../reservas/api/reservas.dto';

export interface ClienteRecompensasDTO {
  cliente: {
    id: number;
    nombre: string;
    apellido?: string | null;
    telefono?: string | null;
  };
  recompensas: RecompensaFidelizacionDTO[];
}
