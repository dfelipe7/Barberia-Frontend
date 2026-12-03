import React, { useEffect, useState, useMemo } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../../auth/AuthContext';
import Spinner from '../../../shared/ui/Spinner';
import ErrorMessage from '../../../shared/ui/ErrorMessage';
import SearchInput from '../../../shared/ui/molecules/SearchInput';
import EmptyState from '../../../shared/ui/molecules/EmptyState';
import { useBarberosGestion, useBarberosCatalogo } from '../api/barberos.facade';
import BarberoCard from '../components/BarberoCard';
import type { BarberoCatalogo, BarberoGestion } from '../types/barberos.types';
import { useToastContext } from '../../../shared/ui/ToastContext';
import { useDebounce } from '../../../shared/lib/useDebounce';
import PageHeader from '../../../shared/ui/organisms/PageHeader';

export const BarberosPage: React.FC = () => {
  const { roles } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { slug } = useParams<{ slug?: string }>();
  const rutaNuevoBarbero = slug ? `/${slug}/barberos/nuevo` : '/barberos/nuevo';

  const esSuperAdmin = roles.includes('SUPERADMIN');
  const esAdministrador = roles.includes('ADMINISTRADOR');
  const puedeConsultarGestion = esSuperAdmin || esAdministrador;
  const puedeCrearBarbero = esSuperAdmin;

  // Estado local para búsqueda inmediata (evita lag en input)
  const [filtroNombre, setFiltroNombre] = useState('');
  const debouncedNombre = useDebounce(filtroNombre, 350);

  // Superadmin y Administrador consultan la lista de gestión interna.
  // Barberos y clientes consultan el catálogo público autorizado sin datos sensibles de gestión.
  const gestionQuery = useBarberosGestion({ estado: 'ACTIVO' }, puedeConsultarGestion);
  const catalogoQuery = useBarberosCatalogo(!puedeConsultarGestion);

  const {
    data: barberosRaw = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = puedeConsultarGestion ? gestionQuery : catalogoQuery;

  const barberos = useMemo(() => {
    if (!barberosRaw) return [];
    if (puedeConsultarGestion) {
      return (barberosRaw as BarberoGestion[]).filter(
        (b) => b.estado === 'ACTIVO' && b.estadoGlobal === 'ACTIVO',
      );
    }
    return barberosRaw as BarberoCatalogo[];
  }, [barberosRaw, puedeConsultarGestion]);

  const { showToast } = useToastContext();

  useEffect(() => {
    const mensaje = location.state?.mensaje as string | undefined;
    if (!mensaje) return;
    showToast('success', mensaje);
    void navigate(location.pathname, { replace: true, state: null });
  }, [location.state?.mensaje, location.pathname, navigate, showToast]);

  const barberosFiltrados = useMemo(() => {
    if (!debouncedNombre.trim()) return barberos;
    const q = debouncedNombre.toLowerCase().trim();
    return barberos.filter((b) => `${b.nombre} ${b.apellido}`.toLowerCase().includes(q));
  }, [barberos, debouncedNombre]);

  const renderContenido = () => {
    if (isLoading && barberos.length === 0) {
      return <Spinner mensaje="Cargando colaboradores..." />;
    }
    if (barberosFiltrados.length === 0) {
      const tituloVacio = debouncedNombre
        ? 'No se encontraron colaboradores que coincidan con el nombre ingresado.'
        : 'No hay colaboradores registrados en el catálogo en este momento.';
      return (
        <EmptyState
          title={tituloVacio}
          actionLabel={debouncedNombre ? 'Limpiar búsqueda' : undefined}
          onAction={debouncedNombre ? () => setFiltroNombre('') : undefined}
        />
      );
    }
    return (
      <div
        className={`row g-2 g-sm-3 g-md-4 catalog-grid-2col search-results-fade ${
          isFetching && barberos.length > 0 ? 'opacity-75' : ''
        }`}
        style={{ transition: 'opacity 150ms ease' }}
      >
        {barberosFiltrados.map((barbero) => (
          <BarberoCard key={barbero.id} barbero={barbero} />
        ))}
      </div>
    );
  };

  return (
    <div className="container-fluid py-2">
      <PageHeader
        title="Colaboradores"
        subtitle="Conoce a nuestros profesionales especializados y agenda tu corte o servicio."
        actions={
          puedeCrearBarbero ? (
            <Link to={rutaNuevoBarbero} className="btn btn-primary w-100 w-sm-auto text-center justify-content-center">
              + Nuevo colaborador
            </Link>
          ) : undefined
        }
      />

      {/* Barra de búsqueda debounced */}
      <div className="mb-4" style={{ maxWidth: '440px' }}>
        <SearchInput
          placeholder="Buscar colaborador por nombre..."
          value={filtroNombre}
          onChange={setFiltroNombre}
          isSearching={filtroNombre !== debouncedNombre}
          ariaLabel="Buscar colaborador por nombre"
        />
      </div>

      {error && (
        <ErrorMessage
          message={error.message || 'No se pudo cargar el equipo de colaboradores.'}
          onRetry={refetch}
        />
      )}

      {renderContenido()}
    </div>
  );
};

export default BarberosPage;
