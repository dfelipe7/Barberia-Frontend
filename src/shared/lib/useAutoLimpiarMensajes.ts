import { useEffect } from 'react';

/**
 * Limpia automáticamente los mensajes de retroalimentación tras `delayMs` milisegundos.
 */
export function useAutoLimpiarMensajes(
  errorAccion: string | null,
  mensajeAccion: string | null,
  onLimpiar: () => void,
  delayMs: number = 5000,
): void {
  useEffect(() => {
    if (!errorAccion && !mensajeAccion) return;
    const timer = window.setTimeout(onLimpiar, delayMs);
    return () => window.clearTimeout(timer);
  }, [errorAccion, mensajeAccion, onLimpiar, delayMs]);
}
