import { describe, it, expect } from 'vitest';
import {
  agruparHorariosPorJornada,
  esFranjaPasada,
  obtenerFechaHoraBogota,
} from './jornadasHorario';

describe('jornadasHorario', () => {
  it('obtenerFechaHoraBogota devuelve formato ISO local YYYY-MM-DDTHH:mm', () => {
    const resultado = obtenerFechaHoraBogota();
    expect(resultado).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  it('esFranjaPasada compara fecha y hora respecto a la hora actual de Bogotá', () => {
    expect(esFranjaPasada('2026-12-03', '09:30:00', '2026-12-03T10:00')).toBe(true);
    expect(esFranjaPasada('2026-12-03', '10:00', '2026-12-03T10:00')).toBe(true);
    expect(esFranjaPasada('2026-12-03', '10:30', '2026-12-03T10:00')).toBe(false);
  });

  it('agruparHorariosPorJornada clasifica en mañana, tarde y noche', () => {
    const slots = [
      { startTime: '08:00', endTime: '08:30' },
      { startTime: '11:30', endTime: '12:00' },
      { startTime: '12:00', endTime: '12:30' },
      { startTime: '16:30', endTime: '17:00' },
      { startTime: '17:00', endTime: '17:30' },
      { startTime: '20:00', endTime: '20:30' },
    ];

    const agrupados = agruparHorariosPorJornada(slots);

    expect(agrupados.horariosManana.map((s) => s.startTime)).toEqual(['08:00', '11:30']);
    expect(agrupados.horariosTarde.map((s) => s.startTime)).toEqual(['12:00', '16:30']);
    expect(agrupados.horariosNoche.map((s) => s.startTime)).toEqual(['17:00', '20:00']);
  });
});
