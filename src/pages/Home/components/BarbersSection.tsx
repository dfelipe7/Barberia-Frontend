import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useBarberosCatalogo, filtrarBarberosConServiciosActivos } from '../../../features/barberos/api/barberos.facade';
import { useServiciosCatalogo } from '../../../features/servicios/api/servicios.facade';
import { useMiBarberoPropioId } from '../../../features/reservas/api/reservas.facade';
import type { BarberoCatalogo } from '../../../features/barberos/types/barberos.types';
import KyriosSpinner from '../../../shared/ui/KyriosSpinner';
import BarberCard from './BarberCard';
import { ArrowUpRightIcon } from './HomeIcons';

interface BarbersSectionProps {
  onReservarBarbero: (barbero: BarberoCatalogo, servicioId?: number) => void;
}

export const BarbersSection: React.FC<BarbersSectionProps> = ({
  onReservarBarbero,
}) => {
  const { slug } = useParams<{ slug?: string }>();
  const basePrefix = slug ? `/${slug}` : '';
  const miBarberoId = useMiBarberoPropioId();
  const { data: barberos = [], isLoading: isLoadingBarberos, error, refetch } = useBarberosCatalogo();
  const { data: servicios = [], isLoading: isLoadingServicios } = useServiciosCatalogo();
  const isLoading = isLoadingBarberos || isLoadingServicios;

  // Filtro de negocio: solo mostrar en la sección pública a barberos con al menos 1 servicio activo asignado
  const barberosConServicios = useMemo(
    () => filtrarBarberosConServiciosActivos(barberos, servicios),
    [barberos, servicios]
  );

  return (
    <section
      id="barberos"
      className="kyrios-section kyrios-section--alt"
      aria-labelledby="barberos-heading"
    >
      <div className="container">
        {/* Encabezado de la sección */}
        <div className="kyrios-section-header text-center mx-auto" style={{ maxWidth: '680px' }}>
          <span className="kyrios-eyebrow justify-content-center mb-2">
            Equipo de Maestros
          </span>
          <h2
            id="barberos-heading"
            className="kyrios-section-title kyrios-title-display"
          >
            Nuestros Barberos
          </h2>
          <p className="kyrios-section-desc mx-auto">
            Profesionales apasionados por la estética masculina, dedicados a brindar una experiencia de corte y cuidado personalizada.
          </p>
        </div>

        {/* Estado: Cargando */}
        {isLoading && (
          <div className="row g-2 g-sm-3 g-md-4 catalog-grid-2col justify-content-center" aria-busy="true" aria-label="Cargando equipo de barberos">
            {[1, 2, 3].map((n) => (
              <div key={n} className="col-6 col-sm-6 col-lg-4">
                <div
                  className="kyrios-barber-card"
                  style={{ opacity: 0.6 }}
                >
                  <div
                    className="kyrios-barber-img-wrap d-flex align-items-center justify-content-center"
                    style={{ background: 'var(--home-surface-alt)' }}
                  >
                    <KyriosSpinner size="sm" aria-hidden="true" />
                  </div>
                  <div className="p-3 text-center">
                    <div
                      className="placeholder-glow mb-2 mx-auto"
                      style={{ height: '18px', width: '60%', background: 'var(--home-surface-border)' }}
                    />
                    <div
                      className="placeholder-glow mx-auto"
                      style={{ height: '13px', width: '40%', background: 'var(--home-meta-border)' }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Estado: Error de red */}
        {error && !isLoading && (
          <div className="text-center py-5 border border-dashed rounded p-4" style={{ borderColor: 'var(--home-surface-border)' }}>
            <p className="kyrios-section-desc mb-3 mx-auto">
              No fue posible cargar el equipo de barberos en este momento.
            </p>
            <button
              type="button"
              className="btn-kyrios-outline btn-sm"
              onClick={() => refetch()}
            >
              Reintentar
            </button>
          </div>
        )}

        {/* Estado: Sin barberos disponibles */}
        {!isLoading && !error && barberosConServicios.length === 0 && (
          <div
            className="text-center py-5 border border-dashed rounded p-4"
            style={{ borderColor: 'var(--home-surface-border)' }}
          >
            <p className="kyrios-section-desc mb-0 mx-auto">
              Nuestro equipo de profesionales estará disponible para reservas muy pronto.
            </p>
          </div>
        )}

        {/* Estado: Lista de Barberos — máx. 3 en Home */}
        {!isLoading && !error && barberosConServicios.length > 0 && (
          <>
            <div className="row g-3 g-lg-4 justify-content-center">
              {barberosConServicios.slice(0, 3).map((barbero) => (
                <div key={barbero.id} className="col-12 col-md-6 col-lg-4">
                  <BarberCard
                    barbero={barbero}
                    onReservar={onReservarBarbero}
                    esMiPerfil={miBarberoId != null && barbero.id === miBarberoId}
                  />
                </div>
              ))}
            </div>

            {/* CTA: solo visible si hay más de 3 barberos */}
            {barberosConServicios.length > 3 && (
              <div className="text-center mt-5">
                <Link
                  to={`${basePrefix}/catalogo/barberos`}
                  className="btn-kyrios-outline d-inline-flex align-items-center gap-2"
                >
                  Ver catálogo completo
                  <ArrowUpRightIcon size={16} />
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};

export default BarbersSection;
