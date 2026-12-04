import { CalendarDays, Percent } from 'lucide-react';
import type { DescuentoAplicableDTO, DiaSemanaDescuento } from '../../../features/descuentos/api/descuentos.dto';

const ORDEN_DIAS: DiaSemanaDescuento[] = [
  'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY',
];

const NOMBRE_DIA: Record<DiaSemanaDescuento, string> = {
  MONDAY: 'lunes',
  TUESDAY: 'martes',
  WEDNESDAY: 'miércoles',
  THURSDAY: 'jueves',
  FRIDAY: 'viernes',
  SATURDAY: 'sábado',
  SUNDAY: 'domingo',
};

interface DiscountScheduleProps {
  evaluacion?: DescuentoAplicableDTO;
  aplicaLabel?: string;
  noAplicaLabel?: string;
}

/** Muestra las condiciones de una promoción activa y resalta si aplica en la fecha evaluada. */
export default function DiscountSchedule({
  evaluacion,
  aplicaLabel,
  noAplicaLabel,
}: Readonly<DiscountScheduleProps>) {
  if (!evaluacion?.descuento?.activo) return null;
  const descuento = evaluacion.descuento;

  const dias = ORDEN_DIAS
    .filter((dia) => descuento.diasSemana.includes(dia))
    .map((dia) => NOMBRE_DIA[dia]);
  const aplicaHoy = evaluacion.aplica && evaluacion.precioFinal !== null;
  const textoAlterno = evaluacion.estado === 'NO_APLICA_DIA' ? 'No aplica hoy' : 'Promoción activa';
  const estado = aplicaHoy
    ? (aplicaLabel ?? '¡Aplica hoy!')
    : (noAplicaLabel ?? textoAlterno);

  return (
    <div
      className={`kyrios-discount-info${aplicaHoy ? ' is-applicable-today' : ''}`}
      aria-label={`Descuento del ${descuento.porcentaje} por ciento. Aplica ${dias.length ? dias.join(', ') : 'en los días configurados'}. ${estado}.`}
    >
      <span className="kyrios-discount-info__percent">
        <Percent size={13} aria-hidden="true" />
        {descuento.porcentaje}% de descuento
      </span>
      <span className="kyrios-discount-info__days">
        <CalendarDays size={13} aria-hidden="true" />
        {dias.length ? dias.join(', ') : 'Días por confirmar'}
      </span>
      <output className="kyrios-discount-info__today">
        {estado}
      </output>
    </div>
  );
}
