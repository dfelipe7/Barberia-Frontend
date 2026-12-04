export type JornadaHorario = 'manana' | 'tarde' | 'noche';

export interface FranjaHorario {
  readonly startTime: string;
  readonly endTime: string;
}

export function obtenerFechaHoraBogota(): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const valor = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((parte) => parte.type === tipo)?.value ?? '';
  return `${valor('year')}-${valor('month')}-${valor('day')}T${valor('hour')}:${valor('minute')}`;
}

export function esFranjaPasada(fecha: string, hora: string, ahoraBogota: string): boolean {
  return `${fecha}T${hora.slice(0, 5)}` <= ahoraBogota;
}

export function agruparHorariosPorJornada<T extends FranjaHorario>(horarios: readonly T[]): {
  horariosManana: T[];
  horariosTarde: T[];
  horariosNoche: T[];
} {
  return {
    horariosManana: horarios.filter((slot) => slot.startTime < '12:00'),
    horariosTarde: horarios.filter((slot) => slot.startTime >= '12:00' && slot.startTime < '17:00'),
    horariosNoche: horarios.filter((slot) => slot.startTime >= '17:00'),
  };
}
