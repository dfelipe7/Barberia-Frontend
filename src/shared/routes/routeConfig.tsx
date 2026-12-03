import type { ReactNode } from 'react';
import { ROLES_APP } from '../lib/autorizacion/roles';
import Dashboard from '../../pages/Dashboard/Dashboard';
import MiPerfilPage from '../../features/perfil/pages/MiPerfilPage';
import UsuariosPage from '../../features/usuarios/pages/UsuariosPage';
import CrearAdministradorPage from '../../features/usuarios/pages/CrearAdministradorPage';
import EditarUsuarioPage from '../../features/usuarios/pages/EditarUsuarioPage';
import BarberosPage from '../../features/barberos/pages/BarberosPage';
import CrearBarberoPage from '../../features/barberos/pages/CrearBarberoPage';
import ServiciosPage from '../../features/servicios/pages/ServiciosPage';
import ProductosPage from '../../features/productos/pages/ProductosPage';
import HorariosPage from '../../features/horarios/pages/HorariosPage';
import ReservasPage from '../../features/reservas/pages/ReservasPage';
import CrearReservaAdministrativaPage from '../../features/reservas/pages/CrearReservaAdministrativaPage';
import WhatsAppConfigPage from '../../features/whatsapp/pages/WhatsAppConfigPage';
import ConfiguracionNegocioPage from '../../features/negocio/pages/ConfiguracionNegocioPage';
import DescuentosPage from '../../features/descuentos/pages/DescuentosPage';
import ReportesPage from '../../features/reportes/pages/ReportesPage';
import ValidarRecompensaPage from '../../features/fidelizacion/pages/ValidarRecompensaPage';
import CalificacionesPage from '../../features/calificaciones/pages/CalificacionesPage';

export interface RouteConfigItem {
  path: string;
  element: ReactNode;
  roles: readonly string[];
}

export const routeConfig: RouteConfigItem[] = [
  { path: '/dashboard', element: <Dashboard />, roles: ROLES_APP },
  { path: '/mi-perfil', element: <MiPerfilPage />, roles: ROLES_APP },
  { path: '/horarios', element: <HorariosPage />, roles: ['BARBERO'] },
  { path: '/reservas', element: <ReservasPage />, roles: ['BARBERO', 'SUPERADMIN', 'ADMINISTRADOR'] },
  { path: '/reservas/nueva', element: <CrearReservaAdministrativaPage />, roles: ['SUPERADMIN', 'ADMINISTRADOR'] },
  { path: '/usuarios', element: <UsuariosPage />, roles: ['SUPERADMIN', 'ADMINISTRADOR'] },
  { path: '/usuarios/:id/editar', element: <EditarUsuarioPage />, roles: ['SUPERADMIN', 'ADMINISTRADOR'] },
  { path: '/barberos', element: <BarberosPage />, roles: ROLES_APP },
  { path: '/barberos/nuevo', element: <CrearBarberoPage />, roles: ['SUPERADMIN'] },
  { path: '/administradores/nuevo', element: <CrearAdministradorPage />, roles: ['SUPERADMIN'] },
  { path: '/servicios', element: <ServiciosPage />, roles: ['SUPERADMIN', 'ADMINISTRADOR'] },
  { path: '/productos', element: <ProductosPage />, roles: ['SUPERADMIN', 'ADMINISTRADOR'] },
  { path: '/descuentos', element: <DescuentosPage />, roles: ['SUPERADMIN', 'ADMINISTRADOR'] },
  { path: '/reportes', element: <ReportesPage />, roles: ['SUPERADMIN', 'ADMINISTRADOR', 'BARBERO'] },
  { path: '/calificaciones', element: <CalificacionesPage />, roles: ['SUPERADMIN', 'ADMINISTRADOR'] },
  { path: '/fidelizacion/recompensas', element: <ValidarRecompensaPage />, roles: ['SUPERADMIN', 'ADMINISTRADOR', 'BARBERO'] },
  { path: '/whatsapp', element: <WhatsAppConfigPage />, roles: ['SUPERADMIN', 'ADMINISTRADOR'] },
  { path: '/configuracion', element: <ConfiguracionNegocioPage />, roles: ['SUPERADMIN', 'ADMINISTRADOR'] },
];
