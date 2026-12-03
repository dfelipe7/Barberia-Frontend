import React, { useState } from 'react';
import {
  Check,
  Copy,
  Mail,
  Percent,
  Phone,
  Scissors,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import Modal from '../../../shared/ui/Modal';
import Button from '../../../shared/ui/Button';
import StatusBadge from '../../../shared/ui/atoms/StatusBadge';
import UserAvatar from '../../../shared/ui/atoms/UserAvatar';
import type { UsuarioDetalle } from '../types/usuarios.types';
import './UserDetailModal.css';

interface UserDetailModalProps {
  usuario: UsuarioDetalle | null;
  onClose: () => void;
}

export const UserDetailModal: React.FC<UserDetailModalProps> = ({ usuario, onClose }) => {
  const [copiadoUsuarioId, setCopiadoUsuarioId] = useState<number | null>(null);

  if (!usuario) return null;
  const copiado = copiadoUsuarioId === usuario.id;

  const tieneRolAdmin =
    usuario.tipoPerfil === 'Administrador' ||
    usuario.tipoPerfil === 'Administrador / Barbero';
  const tieneRolBarbero =
    usuario.tipoPerfil === 'Barbero' ||
    usuario.tipoPerfil === 'Administrador / Barbero';

  const handleCopiarEmail = async () => {
    try {
      await navigator.clipboard.writeText(usuario.email);
      setCopiadoUsuarioId(usuario.id);
      window.setTimeout(() => setCopiadoUsuarioId((prev) => (prev === usuario.id ? null : prev)), 1800);
    } catch {
      // Silenciar si el portapapeles no está disponible
    }
  };

  return (
    <Modal
      isOpen={Boolean(usuario)}
      onClose={onClose}
      title="Ficha de Usuario"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Cerrar
        </Button>
      }
    >
      <div className="user-detail-modal">
        {/* Cabecera destacada del perfil */}
        <div className="user-detail-modal__hero">
          <div className="user-detail-modal__avatar-ring">
            <UserAvatar
              nombre={usuario.nombre}
              apellido={usuario.apellido}
              fotoUrl={usuario.fotoUrl}
              size={84}
            />
          </div>

          <h4 className="user-detail-modal__name">
            {usuario.nombre} {usuario.apellido}
          </h4>

          <div className="user-detail-modal__badges">
            <StatusBadge estado={usuario.estado} tone="role" />

            {tieneRolAdmin && (
              <span
                className={`user-detail-modal__role-pill ${usuario.esSuperAdmin ? 'user-detail-modal__role-pill--super' : ''}`}
              >
                {usuario.esSuperAdmin ? (
                  <>
                    <ShieldCheck size={13} aria-hidden="true" />
                    Superadministrador
                  </>
                ) : (
                  <>
                    <Shield size={13} aria-hidden="true" />
                    Administrador
                  </>
                )}
              </span>
            )}

            {tieneRolBarbero && (
              <span className="user-detail-modal__role-pill">
                <Scissors size={13} aria-hidden="true" />
                Colaborador
              </span>
            )}
          </div>
        </div>

        {/* Datos de contacto y configuración */}
        <div className="user-detail-modal__rows">
          <div className="user-detail-modal__row">
            <div className="user-detail-modal__icon-box" aria-hidden="true">
              <Mail size={18} />
            </div>
            <div className="user-detail-modal__row-body">
              <span className="user-detail-modal__label">Correo electrónico</span>
              <span className="user-detail-modal__value">{usuario.email}</span>
            </div>
            <button
              type="button"
              className="user-detail-modal__copy-btn"
              onClick={() => void handleCopiarEmail()}
              title={copiado ? 'Correo copiado' : 'Copiar correo'}
              aria-label={copiado ? 'Correo copiado' : 'Copiar correo'}
            >
              {copiado ? <Check size={15} className="text-success" /> : <Copy size={15} />}
            </button>
          </div>

          {usuario.telefono && (
            <div className="user-detail-modal__row">
              <div className="user-detail-modal__icon-box" aria-hidden="true">
                <Phone size={18} />
              </div>
              <div className="user-detail-modal__row-body">
                <span className="user-detail-modal__label">Teléfono</span>
                <span className="user-detail-modal__value">{usuario.telefono}</span>
              </div>
            </div>
          )}

          {usuario.porcentajeComision !== undefined && (
            <div className="user-detail-modal__row">
              <div
                className="user-detail-modal__icon-box user-detail-modal__icon-box--success"
                aria-hidden="true"
              >
                <Percent size={18} />
              </div>
              <div className="user-detail-modal__row-body">
                <span className="user-detail-modal__label">Comisión del colaborador</span>
                <span className="user-detail-modal__value fw-bold text-success">
                  {usuario.porcentajeComision}% por servicio
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Desglose por rol si tiene ambos perfiles o estados diferenciados */}
        {(usuario.estadoAdmin || usuario.estadoBarbero) &&
          usuario.tipoPerfil === 'Administrador / Barbero' && (
            <div>
              <span className="user-detail-modal__label mb-2">Estado por rol</span>
              <div className="user-detail-modal__roles-grid">
                {usuario.estadoAdmin && (
                  <div className="user-detail-modal__role-card">
                    <span>Administrador</span>
                    <StatusBadge estado={usuario.estadoAdmin} tone="role" />
                  </div>
                )}
                {usuario.estadoBarbero && (
                  <div className="user-detail-modal__role-card">
                    <span>Colaborador</span>
                    <StatusBadge estado={usuario.estadoBarbero} tone="role" />
                  </div>
                )}
              </div>
            </div>
          )}
      </div>
    </Modal>
  );
};

export default UserDetailModal;
