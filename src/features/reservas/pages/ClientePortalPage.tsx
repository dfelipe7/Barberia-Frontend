import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  Calendar,
  CalendarDays,
  Clock3,
  User,
  Scissors,
  Phone,
  Mail,
  LogOut,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  Gift,
  Sun,
  Moon,
  Monitor,
  Award,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { clientesService } from '../api/reservas.service';
import type { ReservaClienteDTO } from '../api/reservas.dto';
import {
  useMisReservas,
  useCancelarMiReserva,
  usePerfilCliente,
  useActualizarPerfilCliente,
  useTarjetaFidelizacion,
  usePoliticasPublicasReserva,
  useVincularReservaInvitado,
} from '../api/reservas.facade';
import { formatearAntelacionCancelacion } from '../lib/formatoCancelacion';
import { obtenerNegocioSlugActivo } from '../../../shared/lib/http/axios';
import { mapApiError } from '../../../shared/lib/mapApiError';
import { useConfirm } from '../../../shared/contexts/ConfirmContext';
import { useTheme } from '../../../shared/context/ThemeContext';
import BrandLogo from '../../../shared/ui/BrandLogo';
import KyriosSpinner from '../../../shared/ui/KyriosSpinner';
import Button from '../../../shared/ui/Button';
import ErrorMessage from '../../../shared/ui/ErrorMessage';
import { useTenantBrand } from '../../negocio/context/TenantBrandContext';
import { useBodyScrollLock } from '../../../shared/lib/useBodyScrollLock';
import { HistorialCitasCliente } from '../components/HistorialCitasCliente';
import './ClientePortalPage.css';

const formatearFecha = (valor: string) => {
  const [anio, mes, dia] = valor.split('-').map(Number);
  return new Intl.DateTimeFormat('es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(anio, mes - 1, dia, 12));
};

const formatearPrecio = (valor: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(valor);

const mapearEstado = (estado: string) => {
  const estados: Record<string, string> = {
    CONFIRMED: 'Confirmada',
    PENDING: 'Pendiente',
    IN_PROGRESS: 'En atención',
    COMPLETED: 'Completada',
    CANCELLED: 'Cancelada',
    NO_SHOW: 'No asistió',
  };
  return estados[estado] ?? estado;
};

function siguienteTema(actual: string): 'light' | 'dark' | 'system' {
  if (actual === 'system') return 'light';
  if (actual === 'light') return 'dark';
  return 'system';
}

function separarCitas(
  reservas: ReservaClienteDTO[],
  hoyStr: string
): { proximas: ReservaClienteDTO[]; historial: ReservaClienteDTO[] } {
  const proximas: ReservaClienteDTO[] = [];
  const historial: ReservaClienteDTO[] = [];
  for (const r of reservas) {
    if ((r.estado === 'PENDING' || r.estado === 'CONFIRMED') && r.fecha >= hoyStr) {
      proximas.push(r);
    } else {
      historial.push(r);
    }
  }
  return { proximas, historial };
}

function renderIconoTemaCliente(theme: string) {
  if (theme === 'dark') return <Moon size={17} />;
  if (theme === 'light') return <Sun size={17} />;
  return <Monitor size={17} />;
}

function resolverEtiquetaTemaCliente(theme: string): string {
  if (theme === 'dark') return 'Modo oscuro';
  if (theme === 'light') return 'Modo claro';
  return 'Tema del sistema';
}

function formatearFechaTarjeta(valor: string | null): string {
  if (!valor) return 'Fecha no disponible';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return 'Fecha no disponible';
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(fecha);
}

function calcularRutaLoginCliente(slugActivo: string): string {
  return slugActivo
    ? `/${slugActivo}/cliente/iniciar-sesion?returnTo=/${slugActivo}/cliente/mi-cuenta`
    : `/cliente/iniciar-sesion?returnTo=/cliente/mi-cuenta`;
}

export default function ClientePortalPage() {
  const navigate = useNavigate();
  const { slug: paramSlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const confirm = useConfirm();
  const { theme, setTheme, isDark } = useTheme();
  const { nombreNegocio } = useTenantBrand();
  const effectiveName = nombreNegocio || 'Kyrios Barber Studio';

  const slugActivo = paramSlug || obtenerNegocioSlugActivo() || '';
  const sesion = clientesService.obtenerSesion(slugActivo);
  const tokenStaffLocal = slugActivo ? localStorage.getItem(`token_barberia_${slugActivo}`) : null;
  const tieneSesionStaff = Boolean(tokenStaffLocal);

  // Si no hay sesión de cliente activa, redirigir a inicio de sesión
  useEffect(() => {
    if (!sesion) {
      void navigate(calcularRutaLoginCliente(slugActivo), { replace: true });
    }
  }, [sesion, slugActivo, navigate]);

  const tabActiva = searchParams.get('tab') || 'citas';

  // Toggle de tema: claro -> oscuro -> sistema
  const cycleTheme = () => {
    setTheme(siguienteTema(theme));
  };

  const themeLabel = resolverEtiquetaTemaCliente(theme);

  // Consultas React Query
  const {
    data: reservasData,
    isLoading: cargandoReservas,
    error: errorReservas,
    refetch: refetchReservas,
  } = useMisReservas(Boolean(sesion));

  const {
    data: perfil,
  } = usePerfilCliente(Boolean(sesion));

  const {
    data: tarjetaFidelizacion,
    isLoading: cargandoTarjeta,
    error: errorTarjeta,
    refetch: refetchTarjeta,
  } = useTarjetaFidelizacion(Boolean(sesion) && tabActiva === 'fidelizacion');

  const cancelarReserva = useCancelarMiReserva();
  const { data: politicasPublicas } = usePoliticasPublicasReserva(Boolean(sesion));
  const antelacionTexto = politicasPublicas?.reservaCancelacionAntelacionMinutos
    ? formatearAntelacionCancelacion(politicasPublicas.reservaCancelacionAntelacionMinutos)
    : null;
  const actualizarPerfil = useActualizarPerfilCliente();
  const vincularReservaInvitado = useVincularReservaInvitado();

  // Estado del formulario de perfil
  const [telefonoEditado, setTelefonoEditado] = useState<string | null>(null);
  const telefono = telefonoEditado ?? perfil?.telefono ?? '';
  const [guardadoExitoso, setGuardadoExitoso] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null);
  const [idReservaInvitado, setIdReservaInvitado] = useState('');
  const [tokenReservaInvitado, setTokenReservaInvitado] = useState('');
  const [errorVincularReserva, setErrorVincularReserva] = useState<string | null>(null);
  const [reservaVinculada, setReservaVinculada] = useState(false);
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
  const [sidebarContraido, setSidebarContraido] = useState(false);
  useBodyScrollLock(menuMovilAbierto);

  const seleccionarTab = (tab: string) => {
    setSearchParams({ tab });
    setMenuMovilAbierto(false);
  };
  const [idReservaInvitado, setIdReservaInvitado] = useState('');
  const [tokenReservaInvitado, setTokenReservaInvitado] = useState('');
  const [errorVincularReserva, setErrorVincularReserva] = useState<string | null>(null);
  const [reservaVinculada, setReservaVinculada] = useState(false);
  const [selloSeleccionado, setSelloSeleccionado] = useState<number | null>(null);

  const handleCerrarSesion = async () => {
    const aceptado = await confirm({
      title: 'Cerrar sesión',
      message: '¿Estás seguro de que deseas salir de tu cuenta de cliente?',
      confirmLabel: 'Cerrar sesión',
      cancelLabel: 'Cancelar',
      variant: 'warning',
    });
    if (!aceptado) return;
    clientesService.cerrarSesion(slugActivo);
    void navigate(slugActivo ? `/${slugActivo}` : '/', { replace: true });
  };

  const handleGuardarTelefono = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setErrorGuardado(null);
    setGuardadoExitoso(false);

    if (!telefono.trim()) {
      setErrorGuardado('Ingresa un número de WhatsApp válido.');
      return;
    }

    try {
      await actualizarPerfil.mutateAsync({ telefono: telefono.trim() });
      setGuardadoExitoso(true);
      setTimeout(() => setGuardadoExitoso(false), 4000);
    } catch (err) {
      setErrorGuardado(mapApiError(err));
    }
  };

  const extraerDatosEnlaceInvitado = (valor: string): { id?: string; token: string } => {
    const limpio = valor.trim();
    const matchRuta = /\/c\/(\d+)\/([^/?#\s]+)/.exec(limpio);
    if (matchRuta?.[1] && matchRuta?.[2]) {
      return { id: matchRuta[1], token: matchRuta[2] };
    }
    try {
      const url = new URL(limpio);
      const tokenQuery = url.searchParams.get('token');
      const idQuery = url.searchParams.get('id');
      if (tokenQuery) {
        return { id: idQuery?.trim() || undefined, token: tokenQuery.trim() };
      }
    } catch {
      // No es URL completa; se usa el texto tal cual.
    }
    return { token: limpio };
  };

  const handleCambioCodigoOEnlace = (valor: string) => {
    const { id, token } = extraerDatosEnlaceInvitado(valor);
    if (id && !idReservaInvitado.trim()) {
      setIdReservaInvitado(id);
    }
    setTokenReservaInvitado(id ? token : valor);
  };

  const handleVincularReservaInvitado = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorVincularReserva(null);
    setReservaVinculada(false);
    const { id: idExtraido, token: tokenExtraido } = extraerDatosEnlaceInvitado(tokenReservaInvitado);
    const reservaId = Number(idReservaInvitado.trim() || idExtraido);
    if (!Number.isSafeInteger(reservaId) || reservaId <= 0) {
      setErrorVincularReserva('Escribe un número de reserva válido o pega el enlace de tu cita.');
      return;
    }
    if (!tokenExtraido) {
      setErrorVincularReserva('Ingresa el código de gestión o pega el enlace que recibiste por WhatsApp.');
      return;
    }
    try {
      await vincularReservaInvitado.mutateAsync({
        reservaId,
        tokenGestion: tokenExtraido,
      });
      setIdReservaInvitado('');
      setTokenReservaInvitado('');
      setReservaVinculada(true);
      void refetchTarjeta();
    } catch {
      setErrorVincularReserva(
        'No pudimos verificar esa reserva. Revisa el número y el código de gestión e inténtalo de nuevo.',
      );
    }
  };

  const handleCancelarCita = async (reservaId: number, nombreServicio: string, fecha: string, hora: string) => {
    const confirmado = await confirm({
      title: 'Cancelar cita',
      message: (
        <div>
          <p className="mb-2">¿Seguro que deseas cancelar tu turno para <strong>{nombreServicio}</strong>?</p>
          <p className="small text-muted mb-2">Fecha y hora: {fecha} · {hora}</p>
          {antelacionTexto && (
            <p className="small text-muted mb-2">
              Recuerda que las cancelaciones en línea requieren al menos <strong>{antelacionTexto}</strong> de antelación.
            </p>
          )}
          <p className="small text-danger mb-0">La franja horaria se liberará de inmediato para otros clientes.</p>
        </div>
      ),
      confirmLabel: 'Sí, cancelar cita',
      cancelLabel: 'Conservar cita',
      variant: 'danger',
    });

    if (!confirmado) return;

    try {
      await cancelarReserva.mutateAsync(reservaId);
      void refetchReservas();
    } catch (err) {
      await confirm({
        title: 'No se pudo cancelar la cita',
        message: mapApiError(err),
        confirmLabel: 'Entendido',
        hideCancel: true,
        hideConfirmIcon: true,
        variant: 'warning',
      });
    }
  };

  const hoyStr = new Date().toISOString().split('T')[0];
  const { proximas: proximasCitas, historial: historialCitas } = useMemo(() => {
    const lista = reservasData?.reservas ?? [];
    return separarCitas(lista, hoyStr);
  }, [reservasData?.reservas, hoyStr]);

  const iniciales = (sesion?.nombre?.[0] || 'C') + (sesion?.apellido?.[0] || '');

  const seccionesPortal = [
    {
      id: 'citas',
      label: 'Mis Citas',
      icono: Calendar,
      contador: proximasCitas.length,
      pronto: false,
    },
    {
      id: 'perfil',
      label: 'Mi WhatsApp y Contacto',
      icono: User,
      contador: 0,
      pronto: false,
    },
    {
      id: 'fidelizacion',
      label: 'Tarjeta de fidelización',
      icono: Award,
      contador: 0,
      pronto: false,
    },
  ] as const;

  const renderMenuNavegacion = (contraido: boolean) => (
    <nav className="cliente-portal__drawer-nav" aria-label="Opciones del cliente">
      {!contraido && (
        <div className="cliente-portal__drawer-section-label">Mi Portal</div>
      )}
      {seccionesPortal.map((sec) => {
        const Icono = sec.icono;
        const activa = tabActiva === sec.id;
        return (
          <button
            key={sec.id}
            type="button"
            className={`cliente-portal__drawer-item ${activa ? 'is-active' : ''}`}
            onClick={() => seleccionarTab(sec.id)}
            title={sec.label}
            aria-label={sec.label}
          >
            <span className="d-flex align-items-center gap-2 min-w-0">
              <Icono size={18} className="flex-shrink-0" />
              {!contraido && <span className="text-truncate">{sec.label}</span>}
            </span>
            {!contraido && sec.contador > 0 && (
              <span className="cliente-portal__counter-pill">{sec.contador}</span>
            )}
            {!contraido && sec.pronto && (
              <span className="cliente-portal__soon-pill">Pronto</span>
            )}
          </button>
        );
      })}
    </nav>
  );

  const renderAccionesFooter = (esMovil: boolean, contraido: boolean) => (
    <div className="cliente-portal__drawer-footer">
      {esMovil && (
        <Link
          to={slugActivo ? `/${slugActivo}/reservar` : '/reservar'}
          className="btn-kyrios-agendar w-100 justify-content-center"
          onClick={() => setMenuMovilAbierto(false)}
        >
          <Plus size={16} /> Agendar nueva cita
        </Link>
      )}

      {tieneSesionStaff && (
        <Link
          to={slugActivo ? `/${slugActivo}/dashboard` : '/dashboard'}
          className="cliente-portal__drawer-action cliente-portal__drawer-action--staff"
          onClick={() => setMenuMovilAbierto(false)}
          title="Ir al Panel Staff"
          aria-label="Ir al Panel Staff"
        >
          <ShieldCheck size={16} className="flex-shrink-0" />
          {!contraido && <span>Ir al Panel Staff</span>}
        </Link>
      )}

      {esMovil && (
        <Link
          to={slugActivo ? `/${slugActivo}` : '/'}
          className="cliente-portal__drawer-action"
          onClick={() => setMenuMovilAbierto(false)}
        >
          <ArrowLeft size={16} />
          <span>Volver a la barbería</span>
        </Link>
      )}

      {esMovil && (
        <button
          type="button"
          className="cliente-portal__drawer-action cliente-portal__drawer-action--danger"
          onClick={() => {
            setMenuMovilAbierto(false);
            void handleCerrarSesion();
          }}
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
        >
          <LogOut size={16} className="flex-shrink-0" />
          {!contraido && <span>Cerrar sesión</span>}
        </button>
      )}
    </div>
  );

  return (
    <div className="cliente-portal">
      {/* Fondo y luz ambiental */}
      <div className="cliente-portal__ambient-glow" aria-hidden="true" />
      <div className="cliente-portal__grid-pattern" aria-hidden="true" />

      <div className="cliente-portal__container">
        {/* Barra superior de navegación */}
        <div className="cliente-portal__top-nav">
          <div className="d-flex align-items-center gap-2 gap-sm-3 min-w-0">
            <button
              type="button"
              className="cliente-portal__hamburger-btn d-md-none"
              onClick={() => setMenuMovilAbierto(true)}
              aria-label="Abrir menú del portal"
              aria-expanded={menuMovilAbierto}
              aria-controls="cliente-portal-drawer"
            >
              <Menu size={20} />
            </button>
            <Link to={slugActivo ? `/${slugActivo}` : '/'} className="cliente-portal__back-link">
              <ArrowLeft size={16} />
              <span className="d-none d-sm-inline">Volver a la barbería</span>
              <span className="d-inline d-sm-none">Inicio</span>
            </Link>
          </div>
          <div className="d-flex align-items-center gap-2 gap-sm-3 flex-shrink-0">
            {tieneSesionStaff && (
              <Link
                to={slugActivo ? `/${slugActivo}/dashboard` : '/dashboard'}
                className="btn btn-sm d-none d-md-flex align-items-center gap-1"
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  color: '#f59e0b',
                  background: 'rgba(245, 158, 11, 0.15)',
                  border: '1px solid rgba(245, 158, 11, 0.35)',
                  borderRadius: '6px',
                  padding: '4px 10px',
                  textDecoration: 'none',
                }}
                title="Volver a tu panel de administración (Staff)"
              >
                <ShieldCheck size={14} />
                <span>Panel Staff</span>
              </Link>
            )}
            <BrandLogo variant={isDark ? 'white' : 'black'} height={28} alt={effectiveName} />

            {/* Toggle de Modo Claro / Modo Oscuro */}
            <button
              type="button"
              className="cliente-portal__theme-toggle"
              onClick={cycleTheme}
              title={`Cambiar tema (actual: ${themeLabel})`}
              aria-label={`Cambiar tema (actual: ${themeLabel})`}
            >
              {renderIconoTemaCliente(theme)}
            </button>

            <button
              type="button"
              className="cliente-portal__logout-btn d-none d-md-inline-flex"
              onClick={handleCerrarSesion}
              title="Cerrar sesión de cliente"
            >
              <LogOut size={13} />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>

        {/* Menú Lateral (Drawer) para vista móvil */}
        {menuMovilAbierto && (
          <div className="cliente-portal__drawer-root d-md-none">
            <button
              type="button"
              className="cliente-portal__drawer-backdrop"
              onClick={() => setMenuMovilAbierto(false)}
              aria-label="Cerrar menú lateral"
            />
            <aside
              id="cliente-portal-drawer"
              className="cliente-portal__drawer"
              aria-label="Menú lateral de cuenta de cliente"
            >
              <div className="cliente-portal__drawer-header">
                <div className="d-flex align-items-center gap-2 min-w-0">
                  <div className="cliente-portal__drawer-avatar">{iniciales.toUpperCase()}</div>
                  <div className="min-w-0">
                    <div className="cliente-portal__drawer-name text-truncate">
                      {perfil?.nombre || sesion?.nombre} {perfil?.apellido || sesion?.apellido || ''}
                    </div>
                    <div className="cliente-portal__drawer-email text-truncate">
                      {perfil?.email || sesion?.email}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="cliente-portal__drawer-close"
                  onClick={() => setMenuMovilAbierto(false)}
                  aria-label="Cerrar menú"
                >
                  <X size={20} />
                </button>
              </div>

              {renderMenuNavegacion(false)}
              {renderAccionesFooter(true, false)}
            </aside>
          </div>
        )}

        {/* Layout principal: Sidebar fijo/colapsable en escritorio + contenido */}
        <div
          className={`cliente-portal__layout ${sidebarContraido ? 'cliente-portal__layout--collapsed' : ''}`}
        >
          <aside
            className={`cliente-portal__sidebar d-none d-md-flex ${sidebarContraido ? 'cliente-portal__sidebar--collapsed' : ''}`}
            aria-label="Navegación lateral del portal"
          >
            <div className="cliente-portal__sidebar-top">
              {!sidebarContraido && (
                <div className="d-flex align-items-center gap-2 min-w-0">
                  <div className="cliente-portal__drawer-avatar">{iniciales.toUpperCase()}</div>
                  <div className="min-w-0">
                    <div className="cliente-portal__drawer-name text-truncate">
                      {perfil?.nombre || sesion?.nombre} {perfil?.apellido || sesion?.apellido || ''}
                    </div>
                    <div className="cliente-portal__drawer-email text-truncate">
                      {perfil?.email || sesion?.email}
                    </div>
                  </div>
                </div>
              )}
              <button
                type="button"
                className="cliente-portal__sidebar-toggle"
                onClick={() => setSidebarContraido((prev) => !prev)}
                title={sidebarContraido ? 'Expandir menú lateral' : 'Contraer menú lateral'}
                aria-label={sidebarContraido ? 'Expandir menú lateral' : 'Contraer menú lateral'}
                aria-expanded={!sidebarContraido}
              >
                {sidebarContraido ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
              </button>
            </div>
            {renderMenuNavegacion(sidebarContraido)}
            {tieneSesionStaff && renderAccionesFooter(false, sidebarContraido)}
          </aside>

          <main className="cliente-portal__main">
            {perfil && !perfil.telefono && tabActiva !== 'perfil' && (
              <div className="mb-3">
                <button
                  type="button"
                  className="cliente-portal__phone-status cliente-portal__phone-status--missing border-0 text-start mt-0"
                  onClick={() => seleccionarTab('perfil')}
                >
                  <AlertCircle size={13} /> Sin WhatsApp registrado para recordatorios (haz clic para agregarlo)
                </button>
              </div>
            )}
        {/* CONTENIDO PESTAÑA 1: MIS CITAS */}
        {tabActiva === 'citas' && (
          <section aria-labelledby="mis-citas-titulo">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <h1 id="mis-citas-titulo" className="h4 fw-bold mb-0">
                Próximas Citas
              </h1>
              <div className="d-flex flex-wrap align-items-center gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-2"
                  onClick={() => void refetchReservas()}
                  title="Actualizar listado de citas"
                  style={{ borderRadius: '8px' }}
                >
                  <RefreshCw size={13} /> Refrescar
                </button>
                <Link
                  to={slugActivo ? `/${slugActivo}/reservar` : '/reservar'}
                  className="btn-kyrios-agendar btn-sm"
                >
                  <Plus size={15} /> Agendar nueva cita
                </Link>
              </div>
            </div>

            {cargandoReservas && (
              <div className="text-center py-5">
                <KyriosSpinner size="md" mensaje="Cargando tus citas..." />
              </div>
            )}

            {errorReservas && (
              <div className="alert alert-warning mb-4 rounded-3">
                <ErrorMessage message={mapApiError(errorReservas)} />
              </div>
            )}

            {!cargandoReservas && !errorReservas && proximasCitas.length === 0 && (
              <div className="cliente-portal__empty-state">
                <CalendarDays size={48} className="opacity-50 mb-3 mx-auto" style={{ color: 'var(--portal-primary)' }} />
                <h3 className="h5 fw-bold mb-1">No tienes citas próximas agendadas</h3>
                <p className="small text-muted mb-0" style={{ maxWidth: '420px', margin: '0 auto' }}>
                  Elige el servicio de tu preferencia usando el botón <strong>Agendar nueva cita</strong>.
                </p>
              </div>
            )}

            {!cargandoReservas && proximasCitas.length > 0 && (
              <div className="mb-4">
                {proximasCitas.map((reserva: ReservaClienteDTO) => (
                  <div key={reserva.id} className="cliente-ticket-card">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 pb-2 border-bottom" style={{ borderColor: 'var(--portal-card-border)' }}>
                      <div className="d-flex align-items-center gap-2">
                        <span className={`cliente-ticket__badge-status badge-status--${reserva.estado}`}>
                          ● {mapearEstado(reserva.estado)}
                        </span>
                        <span className="small text-muted font-monospace">#{reserva.id}</span>
                      </div>
                      <div className="text-end">
                        <span className="small text-muted d-block" style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Valor servicio</span>
                        <strong className="cliente-ticket__price">
                          {formatearPrecio(reserva.precio)}
                        </strong>
                      </div>
                    </div>

                    <div className="cliente-ticket__details-grid mb-3">
                      <div className="cliente-ticket__cell">
                        <div className="cliente-ticket__cell-header">
                          <Scissors size={14} className="cliente-ticket__cell-icon" />
                          <span className="cliente-ticket__cell-label">Servicio</span>
                        </div>
                        <div className="cliente-ticket__cell-value cliente-ticket__service-title">
                          {reserva.servicio.nombre}
                        </div>
                        <span className="cliente-ticket__cell-sub">Tratamiento profesional</span>
                      </div>

                      <div className="cliente-ticket__cell">
                        <div className="cliente-ticket__cell-header">
                          <User size={14} className="cliente-ticket__cell-icon" />
                          <span className="cliente-ticket__cell-label">Barbero</span>
                        </div>
                        <div className="cliente-ticket__cell-value">
                          {reserva.barbero.nombre} {reserva.barbero.apellido}
                        </div>
                        <span className="cliente-ticket__cell-sub">Especialista asignado</span>
                      </div>

                      <div className="cliente-ticket__cell">
                        <div className="cliente-ticket__cell-header">
                          <Clock3 size={14} className="cliente-ticket__cell-icon" />
                          <span className="cliente-ticket__cell-label">Fecha y horario</span>
                        </div>
                        <div className="cliente-ticket__cell-value">
                          {reserva.hora} – {reserva.horaFin}
                        </div>
                        <span className="cliente-ticket__cell-sub text-capitalize">
                          {formatearFecha(reserva.fecha)}
                        </span>
                      </div>
                    </div>

                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-3 border-top" style={{ borderColor: 'var(--portal-card-border)' }}>
                      {antelacionTexto ? (
                        <span className="small text-surface-muted">
                          Cancelación en línea hasta <strong>{antelacionTexto}</strong> antes
                        </span>
                      ) : (
                        <span />
                      )}
                      <div className="d-flex flex-wrap gap-2 ms-auto">
                      <Link
                        to={slugActivo ? `/${slugActivo}/reservar` : '/reservar'}
                        state={{
                          reservaId: reserva.id,
                          servicioId: reserva.servicio.id,
                          barberoId: reserva.barbero.id,
                          fecha: reserva.fecha,
                        }}
                        className="btn btn-sm btn-outline-primary"
                        style={{ borderRadius: '8px' }}
                      >
                        Reprogramar turno
                      </Link>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        style={{ borderRadius: '8px' }}
                        disabled={cancelarReserva.isPending}
                        onClick={() =>
                          void handleCancelarCita(
                            reserva.id,
                            reserva.servicio.nombre,
                            formatearFecha(reserva.fecha),
                            reserva.hora
                          )
                        }
                      >
                        Cancelar turno
                      </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* HISTORIAL DE CITAS COMPACTO CON FILTROS Y PAGINACIÓN */}
            <HistorialCitasCliente
              citas={historialCitas}
              formatearFecha={formatearFecha}
              formatearPrecio={formatearPrecio}
              mapearEstado={mapearEstado}
              onVolverAAgendar={(reserva) => {
                void navigate(slugActivo ? `/${slugActivo}/reservar` : '/reservar', {
                  state: {
                    servicioId: reserva.servicio.id,
                    barberoId: reserva.barbero.id,
                    paso: 3,
                  },
                });
              }}
            />
          </section>
        )}

        {/* CONTENIDO PESTAÑA 2: MI WHATSAPP Y CONTACTO */}
        {tabActiva === 'perfil' && (
          <section aria-labelledby="mis-datos-titulo">
            <div className="cliente-portal__form-card">
              <div className="mb-4">
                <h2 id="mis-datos-titulo" className="h4 fw-bold mb-1">
                  Datos de Contacto y Notificaciones
                </h2>
                <p className="small text-muted mb-0">
                  Registra tu número de WhatsApp para recibir automáticamente el comprobante de cita, recordatorios previos y confirmación de cambios.
                </p>
              </div>

              {guardadoExitoso && (
                <output
                  className="alert d-flex align-items-center gap-2 mb-4 rounded-3 small d-block w-100"
                  style={{
                    backgroundColor: 'rgba(34, 197, 94, 0.12)',
                    border: '1px solid rgba(34, 197, 94, 0.35)',
                    color: '#16a34a',
                  }}
                >
                  <CheckCircle2 size={18} className="flex-shrink-0" />
                  <span>Tu número de WhatsApp se guardó exitosamente. Tus próximas citas se notificarán a este número.</span>
                </output>
              )}

              {errorGuardado && (
                <div className="alert alert-danger mb-4 rounded-3 small" role="alert">
                  <ErrorMessage message={errorGuardado} />
                </div>
              )}

              <form onSubmit={handleGuardarTelefono}>
                <div className="row g-3">
                  <div className="col-12 col-sm-6">
                    <label htmlFor="cliente-perfil-nombre" className="form-label small fw-semibold text-muted">Nombre</label>
                    <div className="input-group">
                      <span className="input-group-text cliente-portal__input-addon">
                        <User size={16} />
                      </span>
                      <input
                        id="cliente-perfil-nombre"
                        type="text"
                        className="form-control cliente-portal__form-control"
                        value={perfil?.nombre || sesion?.nombre || ''}
                        readOnly
                        disabled
                      />
                    </div>
                  </div>

                  <div className="col-12 col-sm-6">
                    <label htmlFor="cliente-perfil-apellido" className="form-label small fw-semibold text-muted">Apellido</label>
                    <input
                      id="cliente-perfil-apellido"
                      type="text"
                      className="form-control cliente-portal__form-control"
                      value={perfil?.apellido || sesion?.apellido || ''}
                      readOnly
                      disabled
                    />
                  </div>

                  <div className="col-12">
                    <label htmlFor="cliente-perfil-email" className="form-label small fw-semibold text-muted">
                      Correo Electrónico de Google
                    </label>
                    <div className="input-group">
                      <span className="input-group-text cliente-portal__input-addon">
                        <Mail size={16} />
                      </span>
                      <input
                        id="cliente-perfil-email"
                        type="email"
                        className="form-control cliente-portal__form-control"
                        value={perfil?.email || sesion?.email || ''}
                        readOnly
                        disabled
                      />
                      <span
                        className="input-group-text small"
                        style={{
                          backgroundColor: 'rgba(34, 197, 94, 0.12)',
                          color: '#16a34a',
                          border: '1px solid rgba(34, 197, 94, 0.25)',
                        }}
                      >
                        Verificado
                      </span>
                    </div>
                  </div>

                  <div className="col-12">
                    <label htmlFor="perfil-telefono" className="form-label small fw-semibold">
                      Número de WhatsApp <span className="text-danger">*</span>
                    </label>
                    <div className="input-group">
                      <span className="input-group-text cliente-portal__input-addon">
                        <Phone size={16} style={{ color: 'var(--portal-primary)' }} />
                      </span>
                      <input
                        id="perfil-telefono"
                        type="tel"
                        className="form-control cliente-portal__form-control"
                        placeholder="Ej. 300 123 4567"
                        maxLength={30}
                        value={telefono}
                        onChange={(e) => setTelefonoEditado(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-text small text-muted mt-2">
                      📱 Mantén este número actualizado para que nuestro bot oficial te envíe el recordatorio de cita antes de tu turno.
                    </div>
                  </div>
                </div>

                <div className="d-flex justify-content-end mt-4 pt-3 border-top" style={{ borderColor: 'var(--portal-card-border)' }}>
                  <Button
                    type="submit"
                    className="btn-kyrios-save"
                    isLoading={actualizarPerfil.isPending}
                    loadingText="Guardando..."
                  >
                    Guardar WhatsApp
                  </Button>
                </div>
              </form>
            </div>
          </section>
        )}

        {/* CONTENIDO PESTAÑA 3: TARJETA DE FIDELIZACIÓN */}
        {tabActiva === 'fidelizacion' && (
          <section aria-labelledby="fidelizacion-titulo">
            <div className="cliente-fidelizacion__heading">
              <div>
                <span className="cliente-fidelizacion__eyebrow">Beneficios para ti</span>
                <h2 id="fidelizacion-titulo" className="h4 fw-bold mb-1">
                  Tu tarjeta de fidelización
                </h2>
                <p className="text-muted mb-0">
                  Cada cita completada suma una insignia. Al llenar la tarjeta, recibes una recompensa.
                </p>
              </div>
              <button
                type="button"
                className="cliente-fidelizacion__refresh"
                onClick={() => void refetchTarjeta()}
                disabled={cargandoTarjeta}
                aria-label="Actualizar tarjeta de fidelización"
              >
                <RefreshCw size={16} />
                Actualizar
              </button>
            </div>

            {cargandoTarjeta && (
              <div className="cliente-portal__empty-state py-5">
                <KyriosSpinner size="md" mensaje="Cargando tu tarjeta..." />
              </div>
            )}

            {errorTarjeta && (
              <div className="cliente-fidelizacion__error" role="alert">
                <div>
                  <strong>No pudimos cargar tu tarjeta</strong>
                  <p className="mb-0">Intenta de nuevo en unos momentos.</p>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => void refetchTarjeta()}
                >
                  Reintentar
                </button>
              </div>
            )}

            {!cargandoTarjeta && !errorTarjeta && tarjetaFidelizacion && (
              <>
                <section className="cliente-fidelizacion__link-card" aria-labelledby="vincular-reserva-titulo">
                  <div>
                    <span className="cliente-fidelizacion__eyebrow">¿Reservaste como invitado?</span>
                    <h3 id="vincular-reserva-titulo" className="h6 fw-bold mb-1">
                      Vincula una cita completada a tu tarjeta
                    </h3>
                    <p className="small text-muted mb-0">
                      Pega el <strong>enlace de tu cita que recibiste por WhatsApp</strong> (se completará solo) o ingresa el número de reserva y el código final del enlace.
                    </p>
                  </div>
                  <form className="cliente-fidelizacion__link-form" onSubmit={handleVincularReservaInvitado}>
                    <label className="visually-hidden" htmlFor="reserva-invitado-id">Número de reserva</label>
                    <input
                      id="reserva-invitado-id"
                      className="form-control"
                      type="number"
                      min="1"
                      step="1"
                      inputMode="numeric"
                      placeholder="N.º de reserva (ej. 89)"
                      value={idReservaInvitado}
                      onChange={(event) => setIdReservaInvitado(event.target.value)}
                      disabled={vincularReservaInvitado.isPending}
                      required
                    />
                    <label className="visually-hidden" htmlFor="reserva-invitado-token">Código o enlace de la cita</label>
                    <input
                      id="reserva-invitado-token"
                      className="form-control"
                      type="text"
                      autoComplete="off"
                      placeholder="Pega el código o el enlace de WhatsApp"
                      value={tokenReservaInvitado}
                      onChange={(event) => handleCambioCodigoOEnlace(event.target.value)}
                      disabled={vincularReservaInvitado.isPending}
                      required
                    />
                    <button
                      className="btn btn-primary"
                      type="submit"
                      disabled={vincularReservaInvitado.isPending}
                    >
                      {vincularReservaInvitado.isPending ? 'Verificando…' : 'Vincular reserva'}
                    </button>
                  </form>
                  {errorVincularReserva && <p className="cliente-fidelizacion__link-message is-error" role="alert">{errorVincularReserva}</p>}
                  {reservaVinculada && <p className="cliente-fidelizacion__link-message is-success" role="status">La reserva quedó vinculada y tu tarjeta se actualizó.</p>}
                </section>

                <article className="cliente-fidelizacion__card">
                  <div className="cliente-fidelizacion__card-top">
                    <div>
                      <span className="cliente-fidelizacion__brand">{effectiveName}</span>
                      <p className="cliente-fidelizacion__card-caption mb-0">Programa de visitas</p>
                    </div>
                    <span className="cliente-fidelizacion__cycle">
                      Tarjeta {tarjetaFidelizacion.tarjetaActual.ciclo}
                    </span>
                  </div>

                  <div className="cliente-fidelizacion__progress-copy">
                    <div>
                      <span className="cliente-fidelizacion__progress-count">
                        {tarjetaFidelizacion.tarjetaActual.insignias}
                      </span>
                      <span className="cliente-fidelizacion__progress-total">
                        {' '}de {tarjetaFidelizacion.meta} insignias
                      </span>
                    </div>
                    <span className="cliente-fidelizacion__remaining">
                      {(() => {
                        if (tarjetaFidelizacion.tarjetaActual.faltan === 0) {
                          return '¡Tarjeta completada!';
                        }
                        const proximoHito = (tarjetaFidelizacion.hitos ?? []).find(
                          (h) => h.posicion > tarjetaFidelizacion.tarjetaActual.insignias,
                        );
                        if (proximoHito) {
                          const faltanPremio =
                            proximoHito.posicion - tarjetaFidelizacion.tarjetaActual.insignias;
                          return `${faltanPremio === 1 ? 'Falta' : 'Faltan'} ${faltanPremio} ${faltanPremio === 1 ? 'cita' : 'citas'} para: ${proximoHito.descripcion}`;
                        }
                        return 'Te faltan ' + tarjetaFidelizacion.tarjetaActual.faltan;
                      })()}
                    </span>
                  </div>

                  <div
                    className="cliente-fidelizacion__stamps"
                    role="list"
                    aria-label={
                      tarjetaFidelizacion.tarjetaActual.insignias +
                      ' de ' +
                      tarjetaFidelizacion.meta +
                      ' insignias acumuladas'
                    }
                  >
                    {Array.from({ length: tarjetaFidelizacion.meta }, (_, indice) => {
                      const posicion = indice + 1;
                      const ganada = indice < tarjetaFidelizacion.tarjetaActual.insignias;
                      const hito = tarjetaFidelizacion.hitos?.find((h) => h.posicion === posicion);
                      return (
                        <span
                          key={indice}
                          title={hito ? `Sello #${posicion}: ${hito.descripcion}` : `Sello #${posicion}`}
                          onClick={
                            hito
                              ? () =>
                                  setSelloSeleccionado((prev) =>
                                    prev === posicion ? null : posicion,
                                  )
                              : undefined
                          }
                          className={
                            'cliente-fidelizacion__stamp position-relative' + (ganada ? ' is-earned' : '')
                          }
                          style={
                            hito
                              ? {
                                  cursor: 'pointer',
                                  outline:
                                    selloSeleccionado === posicion ? '2px solid #f5d78c' : 'none',
                                  outlineOffset: '2px',
                                }
                              : undefined
                          }
                          role="listitem"
                          aria-label={
                            'Insignia ' +
                            posicion +
                            (ganada ? ', ganada' : ', pendiente') +
                            (hito ? ` — Premio: ${hito.descripcion}` : '')
                          }
                        >
                          {hito ? <Gift size={19} aria-hidden="true" /> : <Award size={19} aria-hidden="true" />}
                          <span
                            style={{
                              position: 'absolute',
                              bottom: '2px',
                              right: '5px',
                              fontSize: '0.6rem',
                              fontWeight: 700,
                              opacity: 0.75,
                            }}
                          >
                            {posicion}
                          </span>
                        </span>
                      );
                    })}
                  </div>

                  {(() => {
                    if (selloSeleccionado === null) return null;
                    const hitoVisible = (tarjetaFidelizacion.hitos ?? []).find(
                      (h) => h.posicion === selloSeleccionado,
                    );
                    if (!hitoVisible) return null;
                    const desbloqueado =
                      hitoVisible.posicion <= tarjetaFidelizacion.tarjetaActual.insignias;
                    const faltan =
                      hitoVisible.posicion - tarjetaFidelizacion.tarjetaActual.insignias;
                    return (
                      <div
                        className="d-flex align-items-center justify-content-between gap-2 rounded-3 px-3 py-2 mt-3 mb-3"
                        style={{
                          background: desbloqueado
                            ? 'rgba(245, 215, 140, 0.14)'
                            : 'rgba(255, 255, 255, 0.06)',
                          border: desbloqueado
                            ? '1px solid rgba(245, 215, 140, 0.45)'
                            : '1px solid rgba(255, 255, 255, 0.14)',
                          fontSize: '0.82rem',
                          color: '#f8fafc',
                        }}
                      >
                        <div className="d-flex align-items-center gap-2 min-w-0">
                          <span
                            className="rounded-pill px-2 fw-bold flex-shrink-0"
                            style={{
                              background: 'rgba(245, 215, 140, 0.22)',
                              color: '#f5d78c',
                              fontSize: '0.72rem',
                              lineHeight: '1.6',
                            }}
                          >
                            #{hitoVisible.posicion}
                          </span>
                          <Gift size={14} style={{ color: '#f5d78c' }} aria-hidden="true" />
                          <span className="text-truncate fw-medium">{hitoVisible.descripcion}</span>
                        </div>
                        <span
                          className="flex-shrink-0 fw-semibold"
                          style={{
                            fontSize: '0.72rem',
                            color: desbloqueado ? '#6ee7b7' : '#cbd5e1',
                          }}
                        >
                          {desbloqueado
                            ? '✓ Alcanzado'
                            : faltan === 1
                              ? 'Falta 1 cita'
                              : `Faltan ${faltan}`}
                        </span>
                      </div>
                    );
                  })()}

                  <div
                    className="cliente-fidelizacion__progress-track"
                    role="progressbar"
                    aria-label="Progreso de la tarjeta"
                    aria-valuemin={0}
                    aria-valuemax={tarjetaFidelizacion.meta}
                    aria-valuenow={tarjetaFidelizacion.tarjetaActual.insignias}
                  >
                    <span
                      className="cliente-fidelizacion__progress-fill"
                      style={{
                        width:
                          Math.min(
                            100,
                            Math.round(
                              (tarjetaFidelizacion.tarjetaActual.insignias /
                                tarjetaFidelizacion.meta) *
                                100,
                            ),
                          ) + '%',
                      }}
                    />
                  </div>
                  <p className="cliente-fidelizacion__card-footnote mb-0">
                    {tarjetaFidelizacion.tarjetaActual.faltan === 0
                      ? 'Tu recompensa ya está registrada en la sección de beneficios.'
                      : 'Completa una cita para sumar tu próxima insignia.'}
                  </p>
                </article>

                <div className="row g-3 mt-1">
                  <div className="col-12 col-lg-6">
                    <section className="cliente-fidelizacion__list-card h-100">
                      <div className="cliente-fidelizacion__list-heading">
                        <div className="cliente-fidelizacion__list-icon">
                          <Award size={18} />
                        </div>
                        <div>
                          <h3 className="h6 fw-bold mb-0">Tarjetas completadas</h3>
                          <p className="small text-muted mb-0">Tu progreso acumulado</p>
                        </div>
                      </div>
                      {tarjetaFidelizacion.tarjetasCompletadas.length === 0 ? (
                        <p className="cliente-fidelizacion__list-empty mb-0">
                          Cuando completes una tarjeta, aparecerá aquí tu historial.
                        </p>
                      ) : (
                        <ul className="cliente-fidelizacion__records">
                          {tarjetaFidelizacion.tarjetasCompletadas.map((completada) => (
                            <li key={completada.ciclo}>
                              <span className="cliente-fidelizacion__record-mark">
                                <Award size={16} />
                              </span>
                              <span className="cliente-fidelizacion__record-copy">
                                <strong>Tarjeta {completada.ciclo}</strong>
                                <small>{formatearFechaTarjeta(completada.completadaEn)}</small>
                              </span>
                              <span className="cliente-fidelizacion__record-total">
                                {completada.insignias} insignias
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </div>

                  <div className="col-12 col-lg-6">
                    <section className="cliente-fidelizacion__list-card h-100">
                      <div className="cliente-fidelizacion__list-heading">
                        <div className="cliente-fidelizacion__list-icon">
                          <Gift size={18} />
                        </div>
                        <div>
                          <h3 className="h6 fw-bold mb-0">Mis recompensas</h3>
                          <p className="small text-muted mb-0">Beneficios de tus tarjetas</p>
                        </div>
                      </div>
                      {tarjetaFidelizacion.recompensas.length === 0 ? (
                        <p className="cliente-fidelizacion__list-empty mb-0">
                          Al completar una tarjeta, tu recompensa se mostrará aquí.
                        </p>
                      ) : (
                        <ul className="cliente-fidelizacion__records">
                          {tarjetaFidelizacion.recompensas.map((recompensa) => (
                            <li key={recompensa.id}>
                              <span className="cliente-fidelizacion__record-mark">
                                <Gift size={16} />
                              </span>
                              <span className="cliente-fidelizacion__record-copy">
                                <strong>{recompensa.descripcion}</strong>
                                <small>
                                  {recompensa.estado === 'DISPONIBLE'
                                    ? 'Emitida '
                                    : recompensa.estado === 'CANJEADA'
                                      ? 'Canjeada '
                                      : 'Venció '}
                                  {formatearFechaTarjeta(
                                    recompensa.estado === 'CANJEADA'
                                      ? recompensa.canjeadaEn ?? recompensa.emitidaEn
                                      : recompensa.estado === 'VENCIDA'
                                        ? recompensa.venceEn ?? recompensa.emitidaEn
                                        : recompensa.emitidaEn,
                                  )}
                                </small>
                              </span>
                              <span
                                className={
                                  'cliente-fidelizacion__reward-state' +
                                  (recompensa.estado === 'DISPONIBLE'
                                    ? ' is-available'
                                    : recompensa.estado === 'VENCIDA'
                                      ? ' is-expired'
                                      : '')
                                }
                              >
                                {recompensa.estado === 'DISPONIBLE'
                                  ? 'Disponible'
                                  : recompensa.estado === 'CANJEADA'
                                    ? 'Canjeada'
                                    : 'Vencida'}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  </div>
                </div>
              </>
            )}
          </section>
        )}
          </main>
        </div>
      </div>
    </div>
  );
}
