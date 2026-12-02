import { describe, expect, it } from 'vitest';
import {
  HORA_FIN_DEFAULT,
  HORA_INICIO_DEFAULT,
  PX_POR_MINUTO,
  aMinutos,
  calcularGeometriaBloque,
  calcularRangoHorasAgenda,
  formatearConteoCitas,
  textoBotonCanceladasAgenda,
} from './agendaGrid.utils';

describe('agendaGrid.utils', () => {
  it('expone constantes base de la grilla', () => {
    expect(HORA_INICIO_DEFAULT).toBe(9);
    expect(HORA_FIN_DEFAULT).toBe(20);
    expect(PX_POR_MINUTO).toBe(1.25);
  });

  it('convierte HH:mm a minutos desde medianoche', () => {
    expect(aMinutos('09:30')).toBe(570);
    expect(aMinutos('14:00:00')).toBe(840);
    expect(aMinutos('00:00')).toBe(0);
  });

  it('calcula rango por defecto cuando no hay reservas', () => {
    const rango = calcularRangoHorasAgenda([]);
    expect(rango.horaInicio).toBe(9);
    expect(rango.horaFin).toBe(20);
    expect(rango.horas).toHaveLength(11);
    expect(rango.horas[0]).toBe(9);
    expect(rango.horas[rango.horas.length - 1]).toBe(19);
  });

  it('expande el rango cuando hay citas antes de las 9 o después de las 20', () => {
    const rango = calcularRangoHorasAgenda([
      { hora: '07:15', horaFin: '08:00', servicio: { duracionMinutos: 45 } },
      { hora: '20:30', horaFin: null, servicio: { duracionMinutos: 45 } },
    ]);
    expect(rango.horaInicio).toBe(7);
    expect(rango.horaFin).toBe(22);
    expect(rango.horas[0]).toBe(7);
    expect(rango.horas[rango.horas.length - 1]).toBe(21);
  });

  it('formatea el texto del botón de canceladas según estado y conteo', () => {
    expect(textoBotonCanceladasAgenda(false, 0)).toBe('Ver canceladas');
    expect(textoBotonCanceladasAgenda(false, 3)).toBe('Ver canceladas (3)');
    expect(textoBotonCanceladasAgenda(true, 0)).toBe('Ocultar canceladas');
    expect(textoBotonCanceladasAgenda(true, 4)).toBe('Ocultar canceladas (4)');
  });

  it('formatea conteo de citas y calcula geometría de bloque', () => {
    expect(formatearConteoCitas(0)).toBe('Sin citas');
    expect(formatearConteoCitas(1)).toBe('1 cita');
    expect(formatearConteoCitas(3)).toBe('3 citas');

    const corta = calcularGeometriaBloque('10:00', null, 30, 9);
    expect(corta.topPx).toBe(77);
    expect(corta.heightPx).toBe(36);
    expect(corta.esCorta).toBe(true);

    const larga = calcularGeometriaBloque('10:00', '11:00', 60, 9);
    expect(larga.heightPx).toBe(71);
    expect(larga.esCorta).toBe(false);
  });
});
