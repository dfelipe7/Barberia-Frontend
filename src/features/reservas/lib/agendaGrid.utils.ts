export const HORA_INICIO_DEFAULT = 9;
export const HORA_FIN_DEFAULT = 20;
export const PX_POR_MINUTO = 1.25;

export function aMinutos(hhmm: string): number {
  const [h, m] = hhmm.slice(0, 5).split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export interface CitaRangoHoras {
  readonly hora: string;
  readonly horaFin?: string | null;
  readonly servicio: { readonly duracionMinutos?: number | null };
}

export function calcularRangoHorasAgenda(reservas: readonly CitaRangoHoras[]): {
  horaInicio: number;
  horaFin: number;
  horas: number[];
} {
  let minH = HORA_INICIO_DEFAULT;
  let maxH = HORA_FIN_DEFAULT;

  for (const r of reservas) {
    const iniH = Math.floor(aMinutos(r.hora) / 60);
    const finMin = r.horaFin
      ? aMinutos(r.horaFin)
      : aMinutos(r.hora) + (r.servicio.duracionMinutos || 45);
    const finH = Math.ceil(finMin / 60);
    if (iniH < minH) minH = Math.max(0, iniH);
    if (finH > maxH) maxH = Math.min(24, finH);
  }

  const horas: number[] = [];
  for (let h = minH; h < maxH; h++) {
    horas.push(h);
  }

  return { horaInicio: minH, horaFin: maxH, horas };
}

export function textoBotonCanceladasAgenda(
  mostrarCanceladas: boolean,
  canceladasCount: number,
): string {
  if (mostrarCanceladas) {
    return canceladasCount > 0 ? `Ocultar canceladas (${canceladasCount})` : 'Ocultar canceladas';
  }
  return canceladasCount > 0 ? `Ver canceladas (${canceladasCount})` : 'Ver canceladas';
}

export function formatearConteoCitas(total: number): string {
  if (total === 0) return 'Sin citas';
  return total === 1 ? '1 cita' : `${total} citas`;
}

export function calcularGeometriaBloque(
  hora: string,
  horaFin: string | null | undefined,
  duracionMinutos: number | null | undefined,
  horaInicioGrid: number,
): { topPx: number; heightPx: number; esCorta: boolean } {
  const inicioMin = aMinutos(hora);
  const finMin = horaFin ? aMinutos(horaFin) : inicioMin + (duracionMinutos || 45);
  const duracion = Math.max(finMin - inicioMin, 25);
  const topPx = (inicioMin - horaInicioGrid * 60) * PX_POR_MINUTO + 2;
  const heightPx = Math.max(duracion * PX_POR_MINUTO - 4, 36);
  return { topPx, heightPx, esCorta: heightPx < 60 };
}
