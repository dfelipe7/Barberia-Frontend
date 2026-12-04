import { describe, it, expect } from 'vitest';
import { formatearAntelacionCancelacion } from './formatoCancelacion';

describe('formatearAntelacionCancelacion', () => {
  it('formatea minutos menores a una hora en singular y plural', () => {
    expect(formatearAntelacionCancelacion(0)).toBe('1 minuto');
    expect(formatearAntelacionCancelacion(1)).toBe('1 minuto');
    expect(formatearAntelacionCancelacion(45)).toBe('45 minutos');
  });

  it('formatea horas exactas en singular y plural', () => {
    expect(formatearAntelacionCancelacion(60)).toBe('1 hora');
    expect(formatearAntelacionCancelacion(120)).toBe('2 horas');
    expect(formatearAntelacionCancelacion(1440)).toBe('24 horas');
  });

  it('formatea horas con minutos restantes en singular y plural', () => {
    expect(formatearAntelacionCancelacion(61)).toBe('1 hora y 1 minuto');
    expect(formatearAntelacionCancelacion(90)).toBe('1 hora y 30 minutos');
    expect(formatearAntelacionCancelacion(125)).toBe('2 horas y 5 minutos');
  });
});
