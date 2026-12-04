/**
 * Formatea una antelación mínima en minutos a un texto legible en horas para el cliente.
 * Ejemplos: 60 -> "1 hora", 120 -> "2 horas", 90 -> "1 hora y 30 minutos", 1440 -> "24 horas".
 */
export function formatearAntelacionCancelacion(minutos: number): string {
  const total = Math.max(1, Math.round(minutos));

  if (total >= 60) {
    const horas = Math.floor(total / 60);
    const resto = total % 60;
    const textoHoras = `${horas} ${horas === 1 ? 'hora' : 'horas'}`;
    if (resto === 0) return textoHoras;
    return `${textoHoras} y ${resto} ${resto === 1 ? 'minuto' : 'minutos'}`;
  }

  return `${total} ${total === 1 ? 'minuto' : 'minutos'}`;
}
