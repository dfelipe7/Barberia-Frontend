import React, { useMemo, useState } from 'react';
import {
  Share2,
  X,
  Scissors,
  Clock,
  Check,
  AlertCircle,
  MapPin,
  CalendarCheck,
  Tag,
} from 'lucide-react';
import type { BarberoCatalogo } from '../../../features/barberos/types/barberos.types';
import type { Servicio } from '../../../features/servicios/types/servicios.types';
import { useServiciosPorBarbero } from '../../../features/servicios/api/servicios.facade';
import { useDisponibilidadReserva } from '../../../features/reservas/api/reservas.facade';
import { hoyISO } from '../../../features/reservas/lib/reservaFechas';
import { useTenantBrand } from '../../../features/negocio/context/TenantBrandContext';
import { obtenerUrlFoto } from '../../../shared/lib/obtenerUrlFoto';
import Modal from '../../../shared/ui/Modal';
import KyriosSpinner from '../../../shared/ui/KyriosSpinner';
import './BarberProfileModal.css';

export interface BarberProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  barbero: BarberoCatalogo | null;
  onReservar: (barbero: BarberoCatalogo, servicioId?: number) => void;
  esMiPerfil?: boolean;
}

type TabType = 'perfil' | 'servicios';

function formatearPrecio(valor: number | string): string {
  const num = typeof valor === 'number' ? valor : Number(valor) || 0;
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(num);
}

function obtenerTextoDisponibilidad(
  cargando: boolean,
  totalSlots: number,
  proximoTurno: string | null,
  compacto = false,
): string {
  if (cargando) {
    return compacto ? 'Consultando turnos...' : 'Consultando horarios...';
  }
  if (totalSlots > 0 && proximoTurno) {
    return compacto
      ? `Disponible hoy · ${proximoTurno}`
      : `Próximo turno: ${proximoTurno} (${totalSlots} disponibles)`;
  }
  return compacto ? 'Sin cupos hoy' : 'Sin turnos disponibles hoy';
}

interface TabServiciosBarberoProps {
  cargando: boolean;
  error: unknown;
  servicios: Servicio[];
  barbero: BarberoCatalogo;
  onReservar: (barbero: BarberoCatalogo, servicioId: number) => void;
  onClose: () => void;
  esMiPerfil?: boolean;
}

const TabServiciosBarbero: React.FC<TabServiciosBarberoProps> = ({
  cargando,
  error,
  servicios,
  barbero,
  onReservar,
  onClose,
  esMiPerfil = false,
}) => {
  if (cargando) {
    return (
      <div className="text-center py-4 d-flex flex-column align-items-center justify-content-center">
        <KyriosSpinner size="sm" />
        <span className="small text-muted mt-2">Cargando servicios del barbero...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-4 px-2">
        <AlertCircle size={24} className="text-danger mb-2" />
        <p className="small text-muted mb-0">
          No pudimos cargar los servicios de este barbero en este momento.
        </p>
      </div>
    );
  }

  if (servicios.length === 0) {
    return (
      <div className="text-center py-4 px-2">
        <Scissors size={28} className="text-secondary opacity-50 mb-2" />
        <p className="small text-muted mb-1">
          Este barbero no tiene servicios asignados actualmente en el sistema.
        </p>
      </div>
    );
  }

  const nombreCompleto = `${barbero.nombre} ${barbero.apellido}`.trim();

  return (
    <div className="barber-modal-service-list">
      {servicios.map((servicio) => (
        <button
          key={servicio.id}
          type="button"
          disabled={esMiPerfil}
          aria-disabled={esMiPerfil}
          className={`barber-modal-service-item barber-modal-service-item--interactive w-100 text-start border-0 bg-transparent p-0${esMiPerfil ? ' opacity-75' : ''}`}
          onClick={() => {
            if (esMiPerfil) return;
            onReservar(barbero, servicio.id);
            onClose();
          }}
          title={
            esMiPerfil
              ? 'No puedes agendarte una cita contigo mismo'
              : `Reservar ${servicio.nombre} con ${nombreCompleto}`
          }
        >
          <div className="barber-modal-service-main">
            <div className="barber-modal-service-icon">
              <Scissors size={16} className="barber-modal-scissor-icon" />
            </div>
            <div className="barber-modal-service-info">
              <h4 className="barber-modal-service-name">{servicio.nombre}</h4>
              <div className="barber-modal-service-meta">
                <span className="barber-modal-service-duration">
                  <Clock size={12} />
                  <span>{servicio.duracionMinutos} min</span>
                </span>
                {servicio.descripcion && (
                  <span className="barber-modal-service-desc" title={servicio.descripcion}>
                    · {servicio.descripcion}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="barber-modal-service-side">
            <span className="barber-modal-service-price">{formatearPrecio(servicio.precio)}</span>
            <span className="barber-modal-service-cta-badge">
              {esMiPerfil ? 'Tu perfil' : 'Elegir'}
            </span>
          </div>
        </button>
      ))}
    </div>
  );
};

interface TabPerfilBarberoProps {
  cantidadServicios: number;
  precioMinimo: number | null;
  totalSlotsHoy: number;
  proximoTurno: string | null;
  cargandoDisp: boolean;
  ubicacionTexto: string;
  onVerServicios: () => void;
}

const TabPerfilBarbero: React.FC<TabPerfilBarberoProps> = ({
  cantidadServicios,
  precioMinimo,
  totalSlotsHoy,
  proximoTurno,
  cargandoDisp,
  ubicacionTexto,
  onVerServicios,
}) => (
  <div className="barber-modal-perfil-content">
    {/* Métricas reales del barbero */}
    <div className="barber-modal-stats-grid">
      <div className="barber-modal-stat-card">
        <div className="barber-modal-stat-icon-wrap">
          <Scissors size={18} />
        </div>
        <div className="barber-modal-stat-data">
          <span className="barber-modal-stat-number">{cantidadServicios}</span>
          <span className="barber-modal-stat-title">
            {cantidadServicios === 1 ? 'Servicio activo' : 'Servicios activos'}
          </span>
        </div>
      </div>

      <div className="barber-modal-stat-card">
        <div className="barber-modal-stat-icon-wrap">
          <Tag size={18} />
        </div>
        <div className="barber-modal-stat-data">
          <span className="barber-modal-stat-number">
            {precioMinimo !== null ? formatearPrecio(precioMinimo) : '—'}
          </span>
          <span className="barber-modal-stat-title">Tarifa desde</span>
        </div>
      </div>

      <div className="barber-modal-stat-card">
        <div className="barber-modal-stat-icon-wrap">
          <CalendarCheck size={18} />
        </div>
        <div className="barber-modal-stat-data">
          <span className="barber-modal-stat-number">
            {cargandoDisp ? '…' : totalSlotsHoy}
          </span>
          <span className="barber-modal-stat-title">Espacios libres hoy</span>
        </div>
      </div>
    </div>

    {/* Ubicación real del negocio y disponibilidad real de hoy */}
    <div className="barber-modal-info-strip">
      <div className="barber-modal-info-item">
        <div className="barber-modal-info-icon-box">
          <MapPin size={16} />
        </div>
        <div className="barber-modal-info-texts">
          <span className="barber-modal-info-label">Ubicación de atención</span>
          <span className="barber-modal-info-value">{ubicacionTexto}</span>
        </div>
      </div>

      <div className="barber-modal-info-item">
        <div className="barber-modal-info-icon-box">
          <Clock size={16} />
        </div>
        <div className="barber-modal-info-texts">
          <span className="barber-modal-info-label">Disponibilidad hoy</span>
          <span className="barber-modal-info-value">
            {obtenerTextoDisponibilidad(cargandoDisp, totalSlotsHoy, proximoTurno)}
          </span>
        </div>
      </div>
    </div>

    {/* Acción principal */}
    <div className="barber-modal-perfil-action">
      <button
        type="button"
        className="barber-modal-cta-primary-btn"
        onClick={onVerServicios}
      >
        <Scissors size={18} />
        <span>Ver Servicios y Reservar Cita</span>
      </button>
    </div>
  </div>
);

export const BarberProfileModal: React.FC<BarberProfileModalProps> = ({
  isOpen,
  onClose,
  barbero,
  onReservar,
  esMiPerfil = false,
}) => {
  const [tabState, setTabState] = useState<{ barberoId: number; tab: TabType } | null>(null);
  const [copiadoId, setCopiadoId] = useState<number | null>(null);
  const { nombreNegocio, direccion, ciudad } = useTenantBrand();
  const fechaHoy = useMemo(() => hoyISO(), []);

  const activeTab: TabType =
    (tabState?.barberoId === barbero?.id ? tabState?.tab : undefined) ?? 'perfil';
  const copiado = copiadoId !== null && copiadoId === barbero?.id;
  const setActiveTab = (tab: TabType) => {
    if (barbero) {
      setTabState({ barberoId: barbero.id, tab });
    }
  };

  // Servicios reales asignados al barbero
  const barberoIdActivo = isOpen && barbero ? barbero.id : null;
  const {
    data: servicios = [],
    isLoading: cargandoServicios,
    error: errorServicios,
  } = useServiciosPorBarbero(barberoIdActivo);

  // Disponibilidad real de hoy para el barbero (usando su primer servicio activo)
  const primerServicioId = servicios[0]?.id;
  const filtroDisp =
    barberoIdActivo && primerServicioId
      ? { barberoId: barberoIdActivo, fecha: fechaHoy, servicioId: primerServicioId }
      : undefined;
  const { data: disponibilidadHoy, isLoading: cargandoDisp } = useDisponibilidadReserva(filtroDisp);

  const precioMinimo = useMemo(() => {
    if (servicios.length === 0) return null;
    return Math.min(...servicios.map((s) => Number(s.precio) || 0));
  }, [servicios]);

  if (!barbero) return null;

  const fotoUrl = obtenerUrlFoto(barbero.fotoUrl);
  const nombreCompleto = `${barbero.nombre} ${barbero.apellido}`.trim();
  const iniciales = `${barbero.nombre.charAt(0)}${barbero.apellido.charAt(0)}`.toUpperCase();

  const slotsHoy = disponibilidadHoy?.slots ?? [];
  const totalSlotsHoy = slotsHoy.length;
  const proximoTurno = slotsHoy[0]?.startTime ?? null;

  const ubicacionSede = [direccion, ciudad].filter(Boolean).join(', ');
  const textoSede = ubicacionSede ? `${nombreNegocio} · ${ubicacionSede}` : nombreNegocio;
  const ubicacionTexto = ubicacionSede || nombreNegocio;

  const handleShare = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        setCopiadoId(barbero.id);
        setTimeout(
          () => setCopiadoId((prev) => (prev === barbero.id ? null : prev)),
          2200,
        );
      }
    } catch {
      // noop
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      hideHeader={true}
      className="barber-profile-dialog"
    >
      <div className="barber-modal-card">
        {/* Barra superior de acciones (Compartir, Cerrar) */}
        <div className="barber-modal-topbar">
          <div className="d-flex align-items-center gap-1">
            <button
              type="button"
              className="barber-modal-btn-icon"
              onClick={handleShare}
              aria-label="Compartir perfil"
              title={copiado ? '¡Enlace copiado!' : 'Compartir perfil'}
            >
              {copiado ? <Check size={18} color="#10B981" /> : <Share2 size={19} />}
            </button>

            {copiado && (
              <span className="badge bg-success-subtle text-success small py-1 px-2 animate-fade">
                ¡Enlace copiado!
              </span>
            )}
          </div>

          <button
            type="button"
            className="barber-modal-btn-icon"
            onClick={onClose}
            aria-label="Cerrar ventana"
          >
            <X size={22} />
          </button>
        </div>

        {/* Avatar Central Hero */}
        <div className="barber-modal-avatar-wrap">
          {fotoUrl ? (
            <img
              src={fotoUrl}
              alt={nombreCompleto}
              className="barber-modal-avatar"
              loading="lazy"
            />
          ) : (
            <div className="barber-modal-avatar-fallback">{iniciales}</div>
          )}
        </div>

        {/* Nombre y Badges reales */}
        <h3 className="barber-modal-name">{nombreCompleto}</h3>

        <div className="barber-modal-badges">
          <span className="barber-modal-badge-item barber-modal-badge-role">
            <Scissors size={14} />
            <span>Barbero profesional</span>
          </span>
          <span className="barber-modal-badge-item barber-modal-badge-rating">
            <Clock size={14} />
            <span>
              {obtenerTextoDisponibilidad(cargandoDisp, totalSlotsHoy, proximoTurno, true)}
            </span>
          </span>
        </div>

        <p className="barber-modal-sede">
          <MapPin size={14} className="barber-modal-sede-icon" />
          <span>{textoSede}</span>
        </p>

        {/* Pills de Navegación (Tabs reales) */}
        <div className="barber-modal-pills" role="tablist">
          <button
            type="button"
            className={`barber-modal-pill ${activeTab === 'perfil' ? 'active' : ''}`}
            onClick={() => setActiveTab('perfil')}
            role="tab"
            aria-selected={activeTab === 'perfil'}
          >
            Resumen
          </button>
          <button
            type="button"
            className={`barber-modal-pill ${activeTab === 'servicios' ? 'active' : ''}`}
            onClick={() => setActiveTab('servicios')}
            role="tab"
            aria-selected={activeTab === 'servicios'}
          >
            Servicios {servicios.length > 0 ? `(${servicios.length})` : ''}
          </button>
        </div>

        {/* Tab 1: Resumen real */}
        {activeTab === 'perfil' && (
          <TabPerfilBarbero
            cantidadServicios={servicios.length}
            precioMinimo={precioMinimo}
            totalSlotsHoy={totalSlotsHoy}
            proximoTurno={proximoTurno}
            cargandoDisp={cargandoDisp}
            ubicacionTexto={ubicacionTexto}
            onVerServicios={() => setActiveTab('servicios')}
          />
        )}

        {/* Tab 2: Servicios reales */}
        {activeTab === 'servicios' && (
          <TabServiciosBarbero
            cargando={cargandoServicios}
            error={errorServicios}
            servicios={servicios}
            barbero={barbero}
            onReservar={onReservar}
            onClose={onClose}
            esMiPerfil={esMiPerfil}
          />
        )}
      </div>
    </Modal>
  );
};

export default BarberProfileModal;
