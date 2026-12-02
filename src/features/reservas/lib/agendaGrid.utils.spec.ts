import { describe, expect, it } from 'vitest';
import {
  HORA_FIN_DEFAULT,
  HORA_INICIO_DEFAULT,
  PX_POR_MINUTO,
  aMinutos,
  calcularRangoHorasAgenda,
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
});
