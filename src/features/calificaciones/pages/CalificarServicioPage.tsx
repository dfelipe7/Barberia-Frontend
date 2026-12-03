import { useEffect, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock3, Scissors, Star } from 'lucide-react';
import { calificacionesService } from '../api/calificaciones.service';
import type { ValidacionInvitacionCalificacionDTO } from '../api/calificaciones.dto';
import './CalificarServicioPage.css';
import { useTenantBrand } from '../../negocio/context/TenantBrandContext';

function mensajeErrorInvitacion(error: unknown): string {
  if (isAxiosError(error)) {
    if (error.response?.status === 409) {
      return 'Este enlace ya se utilizó. Cada reserva puede calificarse una sola vez.';
    }
    if (error.response?.status === 400) {
      return 'El enlace venció o ya no está disponible. Si necesitas ayuda, comunícate con la barbería.';
    }
  }
  return 'No pudimos validar el enlace ahora. Revisa tu conexión e inténtalo de nuevo.';
}

function formatearFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.slice(0, 10).split('-').map(Number);
  if (!anio || !mes || !dia) return fecha;
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(anio, mes - 1, dia, 12));
}

export default function CalificarServicioPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const negocioSlug = searchParams.get('negocio')?.trim() ?? '';
  const [invitacion, setInvitacion] = useState<ValidacionInvitacionCalificacionDTO | null>(null);
  const [cargando, setCargando] = useState(Boolean(token));
  const [errorValidacion, setErrorValidacion] = useState<string | null>(null);
  const [estrellas, setEstrellas] = useState(0);
  const [comentario, setComentario] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [registrada, setRegistrada] = useState(false);

  useEffect(() => {
    let vigente = true;
    if (!token) {
      setCargando(false);
      setInvitacion(null);
      setErrorValidacion('El enlace no contiene un código válido de invitación.');
      return () => { vigente = false; };
    }

    setCargando(true);
    setErrorValidacion(null);
    void calificacionesService.validarInvitacion(token)
      .then((resultado) => {
        if (vigente) setInvitacion(resultado);
      })
      .catch((error: unknown) => {
        if (vigente) setErrorValidacion(mensajeErrorInvitacion(error));
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => { vigente = false; };
  }, [token]);

  const enviarCalificacion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token || estrellas < 1 || estrellas > 5 || enviando) return;

    setEnviando(true);
    setErrorEnvio(null);
    try {
      await calificacionesService.registrarInvitacion(token, {
        estrellas,
        ...(comentario.trim() ? { comentario: comentario.trim() } : {}),
      });
      setRegistrada(true);
    } catch (error: unknown) {
      setErrorEnvio(mensajeErrorInvitacion(error));
    } finally {
      setEnviando(false);
    }
  };

  const urlInicio = negocioSlug ? '/' + encodeURIComponent(negocioSlug) : '/';
  const { mapsUrl } = useTenantBrand();
  const urlGoogleMaps = (() => {
    if (!mapsUrl) return null;
    try {
      const url = new URL(mapsUrl);
      const hostPermitido =
        url.hostname === 'maps.app.goo.gl' ||
        url.hostname === 'maps.google.com' ||
        (url.hostname === 'www.google.com' && url.pathname.startsWith('/maps'));
      return url.protocol === 'https:' && hostPermitido ? url.toString() : null;
    } catch {
      return null;
    }
  })();

  return (
    <main className="rating-public-page">
      <section className="rating-public-card card border-0 shadow-lg" aria-labelledby="rating-title">
        <div className="card-body p-4 p-md-5">
          <div className="rating-public-brand" aria-hidden="true"><Scissors size={20} /></div>

          {registrada ? (
            <div className="text-center py-3">
              <CheckCircle2 size={54} className="text-success mb-3" aria-hidden="true" />
              <h1 className="h2 fw-bold mb-2">¡Gracias por calificarnos!</h1>
              <p className="text-body-secondary mb-3">Tu opinión quedó registrada y nos ayuda a mejorar cada visita.</p>
              {urlGoogleMaps && (
                <a
                  className="btn btn-outline-primary px-4 mb-3"
                  href={urlGoogleMaps}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Dejar una reseña de la barbería en Google
                </a>
              )}
              <div>
                <Link className="btn btn-primary px-4" to={urlInicio}>Volver a la barbería</Link>
              </div>
            </div>
          ) : (
            <>
              <p className="rating-public-eyebrow mb-2">TU OPINIÓN NOS AYUDA</p>
              <h1 id="rating-title" className="h2 fw-bold mb-2">Califica tu experiencia</h1>
              <p className="text-body-secondary mb-4">Cuéntanos cómo te fue con el servicio que recibiste.</p>

              {cargando ? (
                <div className="text-center py-5" role="status">Validando tu invitación…</div>
              ) : errorValidacion ? (
                <div className="alert alert-warning mb-0" role="alert">
                  <p className="mb-3">{errorValidacion}</p>
                  <Link className="btn btn-outline-secondary btn-sm" to={urlInicio}>Ir a la barbería</Link>
                </div>
              ) : invitacion ? (
                <>
                  <div className="rating-appointment-summary mb-4">
                    <div className="fw-semibold">{invitacion.reserva.negocio}</div>
                    <div>{invitacion.reserva.servicio} con {invitacion.reserva.barbero}</div>
                    <div className="small text-body-secondary d-flex align-items-center gap-2 mt-2">
                      <Clock3 size={15} aria-hidden="true" />
                      {formatearFecha(invitacion.reserva.fecha)} · {invitacion.reserva.horaInicio}
                    </div>
                  </div>

                  <form onSubmit={(event) => void enviarCalificacion(event)}>
                    <fieldset className="border-0 p-0 mb-4">
                      <legend className="form-label fw-semibold mb-2">¿Cuántas estrellas le das a tu servicio?</legend>
                      <div className="rating-star-picker" role="group" aria-label="Selecciona una calificación entre una y cinco estrellas">
                        {Array.from({ length: invitacion.estrellasMaximas }, (_, index) => {
                          const valor = index + 1;
                          return (
                            <button
                              key={valor}
                              type="button"
                              className={`rating-star-button${estrellas >= valor ? ' is-selected' : ''}`}
                              aria-label={`${valor} ${valor === 1 ? 'estrella' : 'estrellas'}`}
                              aria-pressed={estrellas === valor}
                              onClick={() => setEstrellas(valor)}
                            >
                              <Star size={34} fill={estrellas >= valor ? 'currentColor' : 'none'} />
                            </button>
                          );
                        })}
                      </div>
                      <div className="small text-body-secondary mt-2" aria-live="polite">
                        {estrellas ? `${estrellas} de ${invitacion.estrellasMaximas} estrellas` : 'Selecciona una calificación'}
                      </div>
                    </fieldset>

                    <label htmlFor="rating-comment" className="form-label fw-semibold">Comentario <span className="text-body-secondary fw-normal">(opcional)</span></label>
                    <textarea
                      id="rating-comment"
                      className="form-control mb-1"
                      rows={4}
                      maxLength={500}
                      value={comentario}
                      onChange={(event) => setComentario(event.target.value)}
                      placeholder="¿Qué fue lo que más te gustó?"
                    />
                    <div className="text-end small text-body-secondary mb-3">{comentario.length}/500</div>

                    {errorEnvio && <div className="alert alert-warning py-2" role="alert">{errorEnvio}</div>}
                    <button type="submit" className="btn btn-primary btn-lg w-100" disabled={estrellas === 0 || enviando}>
                      {enviando ? 'Enviando…' : 'Enviar calificación'}
                    </button>
                    <p className="small text-body-secondary text-center mt-3 mb-0">Este enlace permite registrar una sola opinión.</p>
                  </form>
                </>
              ) : null}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
