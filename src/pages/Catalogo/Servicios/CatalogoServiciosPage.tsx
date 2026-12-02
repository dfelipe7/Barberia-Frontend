import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useSearchParams, useNavigate, useParams } from 'react-router-dom';
import { Scissors } from 'lucide-react';
import '../../Home/home.css';
import { useServiciosCatalogo, esServicioActivoConBarberos } from '../../../features/servicios/api/servicios.facade';
import { useEvaluarDescuentosBatch } from '../../../features/descuentos/api/descuentos.facade';
import type { DescuentoAplicableDTO } from '../../../features/descuentos/api/descuentos.dto';
import type { Servicio } from '../../../features/servicios/types/servicios.types';
import HomeNavbar from '../../Home/components/HomeNavbar';
import HomeFooter from '../../Home/components/HomeFooter';
import ServiceCard from '../../Home/components/ServiceCard';
import KyriosSpinner from '../../../shared/ui/KyriosSpinner';
import SearchInput from '../../../shared/ui/molecules/SearchInput';
import EmptyState from '../../../shared/ui/molecules/EmptyState';
import { useDebounce } from '../../../shared/lib/useDebounce';
import { useAuth } from '../../../auth/AuthContext';

/* ─── Skeletons reutilizables ──────────────────────────────────────────────── */
const ServiceSkeleton: React.FC = () => (
  <div className="kyrios-service-card" style={{ opacity: 0.6 }}>
    <div
      className="kyrios-service-img-wrap d-flex align-items-center justify-content-center"
      style={{ background: 'var(--home-surface-alt)' }}
    >
      <KyriosSpinner size="sm" aria-hidden="true" />
    </div>
    <div className="p-4">
      <div className="placeholder-glow mb-2" style={{ height: '22px', width: '60%', background: 'var(--home-surface-border)' }} />
      <div className="placeholder-glow mb-1" style={{ height: '14px', width: '90%', background: 'var(--home-meta-border)' }} />
      <div className="placeholder-glow" style={{ height: '14px', width: '75%', background: 'var(--home-meta-border)' }} />
    </div>
  </div>
);

function filtrarServicios(servicios: Servicio[], query: string): Servicio[] {
  const activos = servicios.filter(esServicioActivoConBarberos);
  const limpio = query.trim().toLowerCase();
  if (!limpio) return activos;
  return activos.filter((s) => s.nombre.toLowerCase().includes(limpio));
}

function textoResultadosServicios(total: number): string {
  if (total === 0) return 'Sin resultados';
  return `${total} servicio${total !== 1 ? 's' : ''} encontrado${total !== 1 ? 's' : ''}`;
}

function fechaActualBogota(): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const valor = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((parte) => parte.type === tipo)?.value ?? '';
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

/* ─── Página principal ─────────────────────────────────────────────────────── */
const CatalogoServiciosPage: React.FC = () => {
  const navigate = useNavigate();
  const { slug } = useParams<{ slug?: string }>();
  const basePrefix = slug ? `/${slug}` : '';
  const { isAuthenticated, nombre } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const debouncedQuery = useDebounce(query, 350);

  // Actualiza la URL sin crear entradas en el historial al buscar
  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    if (debouncedQuery.trim()) {
      params.set('q', debouncedQuery.trim());
    } else {
      params.delete('q');
    }
    setSearchParams(params, { replace: true });
  }, [debouncedQuery, setSearchParams, searchParams]);

  // Título dinámico gestionado por TenantBrandContext

  const { data: servicios = [], isLoading, error, refetch } = useServiciosCatalogo();
  const idsServicios = useMemo(
    () => servicios.filter(esServicioActivoConBarberos).map((servicio) => servicio.id),
    [servicios],
  );
  const fechaEvaluacion = useMemo(fechaActualBogota, []);
  const { data: evaluacionesDescuento } = useEvaluarDescuentosBatch(
    { servicioIds: idsServicios, fecha: fechaEvaluacion },
    idsServicios.length > 0,
  );
  const descuentosPorServicio = useMemo(
    () => new Map<number, DescuentoAplicableDTO>(
      (evaluacionesDescuento?.servicios ?? []).map((evaluacion) => [evaluacion.elementoId, evaluacion] as const),
    ),
    [evaluacionesDescuento],
  );
  const serviciosFiltrados = useMemo(
    () => filtrarServicios(servicios, debouncedQuery),
    [servicios, debouncedQuery]
  );

  const handleLogin = useCallback(() => {
    // La lógica de login la gestiona Google OAuth a través del AuthContext
    window.location.href = '/dashboard';
  }, []);

  const limpiarBusqueda = useCallback(() => setQuery(''), []);

  const isSearching = query !== debouncedQuery;

  return (
    <div className="kyrios-home d-flex flex-column" style={{ minHeight: '100dvh' }}>
      <HomeNavbar
        isAuthenticated={isAuthenticated}
        nombre={nombre}
        onLogin={handleLogin}
      />

      {/* ── Breadcrumb + buscador ─────────────────────────────────────────── */}
      <section
        className="kyrios-section"
        style={{ paddingTop: 'clamp(4rem, 8vw, 5.5rem)', paddingBottom: 'clamp(1.5rem, 3vw, 2rem)' }}
        aria-labelledby="catalogo-servicios-heading"
      >
        <div className="container">
          {/* h1 oculto visualmente: mantiene jerarquía para SEO y lectores de pantalla */}
          <h1 id="catalogo-servicios-heading" className="visually-hidden">Catálogo de Servicios</h1>

          {/* Breadcrumb accesible */}
          <nav aria-label="Ruta de navegación" className="mb-3">
            <ol className="d-flex align-items-center gap-1 list-unstyled mb-0" style={{ fontSize: '0.8rem' }}>
              <li>
                <Link to={basePrefix || "/"} className="kyrios-footer-link">Inicio</Link>
              </li>
              <li aria-hidden="true" className="text-surface-muted">/</li>
              <li className="text-surface-muted" aria-current="page">Servicios</li>
            </ol>
          </nav>

          {/* Buscador */}
          <div className="mx-auto" style={{ maxWidth: '480px' }}>
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Buscar servicio por nombre o descripción…"
              ariaLabel="Buscar en el catálogo de servicios"
              isSearching={isSearching}
            />
          </div>
        </div>
      </section>

      {/* ── Grid de resultados ── */}
      <section
        className="kyrios-section kyrios-section--alt"
        style={{ paddingTop: 'clamp(2rem, 4vw, 3rem)', flex: 1 }}
      >
        <div className="container">
          {/* Estado: Cargando */}
          {isLoading && (
            <div className="row g-2 g-sm-3 g-md-4 catalog-grid-2col" aria-busy="true" aria-label="Cargando catálogo de servicios">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="col-6 col-md-6 col-lg-4">
                  <ServiceSkeleton />
                </div>
              ))}
            </div>
          )}

          {/* Estado: Error de red */}
          {!isLoading && error && (
            <div className="text-center py-5">
              <p className="kyrios-section-desc mb-3 mx-auto">
                No se pudo cargar el catálogo de servicios en este momento.
              </p>
              <button type="button" className="btn-kyrios-dark px-3 py-1" onClick={() => refetch()}>
                Reintentar
              </button>
            </div>
          )}

          {/* Resultados con aria-live para lectores de pantalla */}
          {!isLoading && !error && (
            <div
              aria-live="polite"
              aria-atomic="true"
              className="search-results-fade"
            >
              {/* Contador de resultados (solo con búsqueda activa) */}
              {debouncedQuery.trim() && (
                <output className="text-surface-muted small mb-4 text-center d-block">
                  {textoResultadosServicios(serviciosFiltrados.length)}
                </output>
              )}

              {/* Grid */}
              {serviciosFiltrados.length > 0 ? (
                <div className="row g-3 g-lg-4">
                  {serviciosFiltrados.map((servicio: Servicio) => (
                    <div key={servicio.id} className="col-12 col-md-6 col-lg-4">
                      <ServiceCard
                        servicio={servicio}
                        evaluacionDescuento={descuentosPorServicio.get(servicio.id)}
                        onReservar={(s) => {
                          void navigate(`${basePrefix}/reservar`, {
                            state: { servicioId: s.id, origen: 'servicio' },
                          });
                        }}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ animation: 'var(--catalog-empty-fade, fadeInUp 150ms ease-out)' }}>
                  <EmptyState
                    icon={<Scissors size={40} />}
                    title={debouncedQuery.trim() ? 'Sin resultados para tu búsqueda' : 'Próximamente disponible'}
                    description={
                      debouncedQuery.trim()
                        ? `No encontramos servicios que coincidan con "${debouncedQuery}".`
                        : 'Estamos preparando el catálogo de servicios. Vuelve pronto.'
                    }
                    actionLabel={debouncedQuery.trim() ? 'Limpiar búsqueda' : undefined}
                    onAction={debouncedQuery.trim() ? limpiarBusqueda : undefined}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <HomeFooter />
    </div>
  );
};

export default CatalogoServiciosPage;
