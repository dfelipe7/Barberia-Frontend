import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  MAX_EMAIL,
  MAX_NOMBRE_APELLIDO,
  MAX_TELEFONO,
} from '../../../shared/schemas/comunes.schema';
import { useServiciosCatalogo } from '../../servicios/api/servicios.facade';
import { reservasKeys } from '../api/reservas.keys';
import {
  useBuscarClientesAdministrativos,
  useCrearReservaAdministrativa,
  useDisponibilidadReserva,
} from '../api/reservas.facade';
import type { ClienteAdministrativoDTO } from '../api/reservas.dto';
import { reservasService } from '../api/reservas.service';
import { mapApiError } from '../../../shared/lib/mapApiError';
import Button from '../../../shared/ui/Button';
import ErrorMessage from '../../../shared/ui/ErrorMessage';
import BackLink from '../../../shared/ui/BackLink';
import { SelectorJornadasHorarios } from '../components/SelectorJornadasHorarios';
import {
  agruparHorariosPorJornada,
  esFranjaPasada,
  obtenerFechaHoraBogota,
  type JornadaHorario,
} from '../lib/jornadasHorario';

type TipoCliente = 'registrado' | 'invitado';

const fechaISO = (fecha: Date) => {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
};

const formatearPrecio = (precio: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(precio);

interface ValidarPayloadParams {
  servicioSeleccionado?: any;
  barberoSeleccionado?: any;
  fecha: string;
  hora: string | null;
  tipoCliente: TipoCliente;
  cliente: ClienteAdministrativoDTO | null;
  nombreInvitado: string;
  apellidoInvitado: string;
  telefonoInvitado: string;
  emailInvitado: string;
  emailInvitadoInvalido: boolean;
}

function validarYConstruirPayload(params: ValidarPayloadParams): { error?: string; datos?: any } {
  const {
    servicioSeleccionado,
    barberoSeleccionado,
    fecha,
    hora,
    tipoCliente,
    cliente,
    nombreInvitado,
    apellidoInvitado,
    telefonoInvitado,
    emailInvitado,
    emailInvitadoInvalido,
  } = params;

  if (!servicioSeleccionado || !barberoSeleccionado || !fecha || !hora) {
    return { error: 'Faltan campos requeridos para la reserva.' };
  }
  if (tipoCliente === 'registrado' && !cliente) {
    return { error: 'Busca y selecciona un cliente registrado.' };
  }
  if (tipoCliente === 'invitado' && (!nombreInvitado.trim() || !telefonoInvitado.trim())) {
    return { error: 'El nombre y el teléfono son obligatorios para el cliente invitado.' };
  }
  if (tipoCliente === 'invitado' && emailInvitadoInvalido) {
    return { error: 'Escribe un correo electrónico válido o deja el campo vacío.' };
  }

  const datos = {
    servicioId: servicioSeleccionado.id,
    barberoId: barberoSeleccionado.id,
    fecha,
    hora,
    ...(tipoCliente === 'registrado' && cliente ? { clienteId: cliente.id } : {}),
    ...(tipoCliente === 'invitado'
      ? {
          nombre: nombreInvitado.trim(),
          apellido: apellidoInvitado.trim() || undefined,
          telefono: telefonoInvitado.trim(),
          ...(emailInvitado.trim() ? { email: emailInvitado.trim() } : {}),
        }
      : {}),
  };

  return { datos };
}

interface HorariosDisponiblesSelectorProps {
  barberoSeleccionado?: any;
  isLoading: boolean;
  isError: boolean;
  error: any;
  isFetching: boolean;
  onRefetch: () => void;
  horasDisponibles: { startTime: string; endTime: string; available: boolean }[];
  horaSeleccionada: string | null;
  onSeleccionarHora: (hora: string) => void;
}

const HorariosDisponiblesSelector: React.FC<HorariosDisponiblesSelectorProps> = ({
  barberoSeleccionado,
  isLoading,
  isError,
  error,
  isFetching,
  onRefetch,
  horasDisponibles,
  horaSeleccionada,
  onSeleccionarHora,
}) => {
  const [jornadaSeleccionada, setJornadaSeleccionada] = useState<JornadaHorario>('manana');

  if (!barberoSeleccionado) {
    return <p className="small text-surface-muted mb-0">Selecciona primero un servicio y un barbero.</p>;
  }

  if (isLoading) {
    return <output className="small text-surface-muted d-block">Consultando disponibilidad...</output>;
  }

  if (isError) {
    return (
      <div>
        <ErrorMessage message={mapApiError(error)} />
        <Button className="mt-2" type="button" size="sm" variant="outline-warning" onClick={onRefetch} isLoading={isFetching}>
          Reintentar
        </Button>
      </div>
    );
  }

  if (horasDisponibles.length === 0) {
    return <p className="alert alert-light border mb-0">No hay horarios disponibles en esta fecha. Prueba otro día.</p>;
  }

  const { horariosManana, horariosTarde, horariosNoche } = agruparHorariosPorJornada(horasDisponibles);

  return (
    <SelectorJornadasHorarios
      horariosManana={horariosManana}
      horariosTarde={horariosTarde}
      horariosNoche={horariosNoche}
      jornadaSeleccionada={jornadaSeleccionada}
      onCambiarJornada={setJornadaSeleccionada}
      horaSeleccionada={horaSeleccionada}
      onSeleccionarHora={onSeleccionarHora}
    />
  );
};

const ReservaCreadaAlert: React.FC<{
  creada: Awaited<ReturnType<typeof reservasService.crearReservaAdministrativa>>;
  onReset: () => void;
}> = ({ creada, onReset }) => (
  <output className="alert alert-success d-block">
    <h2 className="h5 fw-bold">Reserva creada</h2>
    <p>{creada.mensaje} · Reserva #{creada.id}</p>
    <p className="mb-3">{creada.servicio.nombre} · {creada.fecha} · {creada.hora}–{creada.horaFin} · {formatearPrecio(creada.servicio.precio)}</p>
    <div className="d-flex flex-wrap gap-2">
      <Button type="button" onClick={onReset}>Crear otra reserva</Button>
      <BackLink to="/reservas">Volver a reservas</BackLink>
    </div>
  </output>
);

interface ClienteInvitadoFormProps {
  nombreInvitado: string;
  setNombreInvitado: (v: string) => void;
  apellidoInvitado: string;
  setApellidoInvitado: (v: string) => void;
  telefonoInvitado: string;
  setTelefonoInvitado: (v: string) => void;
  emailInvitado: string;
  setEmailInvitado: (v: string) => void;
  emailInvitadoInvalido: boolean;
  setErrorAccion: (v: string | null) => void;
}

const ClienteInvitadoForm: React.FC<ClienteInvitadoFormProps> = ({
  nombreInvitado,
  setNombreInvitado,
  apellidoInvitado,
  setApellidoInvitado,
  telefonoInvitado,
  setTelefonoInvitado,
  emailInvitado,
  setEmailInvitado,
  emailInvitadoInvalido,
  setErrorAccion,
}) => (
  <div className="row g-3">
    <div className="col-12">
      <label htmlFor="invitado-nombre-admin" className="form-label">Nombre <span className="text-surface-muted fw-normal">(máx. {MAX_NOMBRE_APELLIDO})</span></label>
      <input id="invitado-nombre-admin" className="form-control" autoComplete="given-name" value={nombreInvitado} maxLength={MAX_NOMBRE_APELLIDO} onChange={(event) => setNombreInvitado(event.target.value)} />
      <div className="form-text text-end">{nombreInvitado.length}/{MAX_NOMBRE_APELLIDO}</div>
    </div>
    <div className="col-12">
      <label htmlFor="invitado-apellido-admin" className="form-label">Apellido <span className="text-surface-muted fw-normal">(máx. {MAX_NOMBRE_APELLIDO})</span></label>
      <input id="invitado-apellido-admin" className="form-control" autoComplete="family-name" value={apellidoInvitado} maxLength={MAX_NOMBRE_APELLIDO} onChange={(event) => setApellidoInvitado(event.target.value)} />
      <div className="form-text text-end">{apellidoInvitado.length}/{MAX_NOMBRE_APELLIDO}</div>
    </div>
    <div className="col-12">
      <label htmlFor="invitado-telefono-admin" className="form-label">Teléfono <span className="text-surface-muted fw-normal">(máx. {MAX_TELEFONO})</span></label>
      <input id="invitado-telefono-admin" type="tel" className="form-control" autoComplete="tel" value={telefonoInvitado} maxLength={MAX_TELEFONO} onChange={(event) => setTelefonoInvitado(event.target.value)} />
      <div className="form-text text-end">{telefonoInvitado.length}/{MAX_TELEFONO}</div>
    </div>
    <div className="col-12">
      <label htmlFor="invitado-email-admin" className="form-label">Correo electrónico <span className="text-surface-muted fw-normal">(opcional · máx. {MAX_EMAIL})</span></label>
      <input id="invitado-email-admin" type="email" className={'form-control' + (emailInvitadoInvalido ? ' is-invalid' : '')} autoComplete="email" value={emailInvitado} maxLength={MAX_EMAIL} aria-invalid={emailInvitadoInvalido} onChange={(event) => { setEmailInvitado(event.target.value); setErrorAccion(null); }} />
      {emailInvitadoInvalido ? (
        <div className="invalid-feedback d-block">Escribe un correo válido o deja el campo vacío.</div>
      ) : (
        <div className="form-text text-end">{emailInvitado.length}/{MAX_EMAIL}</div>
      )}
    </div>
  </div>
);

interface ClienteRegistradoFormProps {
  busquedaCliente: string;
  setBusquedaCliente: (v: string) => void;
  setConsultarClientes: (v: boolean) => void;
  cliente: ClienteAdministrativoDTO | null;
  setCliente: (c: ClienteAdministrativoDTO | null) => void;
  clientes: {
    isFetching: boolean;
    isError: boolean;
    error: unknown;
    data?: ClienteAdministrativoDTO[];
  };
}

const ClienteRegistradoForm: React.FC<ClienteRegistradoFormProps> = ({
  busquedaCliente,
  setBusquedaCliente,
  setConsultarClientes,
  cliente,
  setCliente,
  clientes,
}) => (
  <>
    <label htmlFor="buscar-cliente-reserva" className="form-label">Busca por nombre, teléfono o correo</label>
    <div className="input-group mb-3">
      <input id="buscar-cliente-reserva" className="form-control" maxLength={150} value={busquedaCliente} onChange={(event) => { setBusquedaCliente(event.target.value); setConsultarClientes(false); setCliente(null); }} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); setConsultarClientes(true); } }} />
      <Button type="button" variant="outline-primary" disabled={busquedaCliente.trim().length < 3} onClick={() => setConsultarClientes(true)}>Buscar</Button>
    </div>
    {clientes.isFetching && <output className="small text-surface-muted d-block">Buscando clientes...</output>}
    {clientes.isError && <ErrorMessage message={mapApiError(clientes.error)} />}
    {clientes.data?.length === 0 && <p className="small text-surface-muted">No se encontraron clientes para esa búsqueda.</p>}
    {Boolean(clientes.data?.length) && (
      <div className="list-group mb-3" aria-label="Resultados de clientes">
        {clientes.data?.map((opcion) => (
          <button key={opcion.id} type="button" className={`list-group-item list-group-item-action ${cliente?.id === opcion.id ? 'active' : ''}`} aria-pressed={cliente?.id === opcion.id} onClick={() => setCliente(opcion)}>
            <span className="fw-semibold d-block">{opcion.nombre} {opcion.apellido ?? ''}</span>
            <span className="small">{[opcion.email, opcion.telefono].filter(Boolean).join(' · ')}</span>
          </button>
        ))}
      </div>
    )}
    {cliente && <p className="small text-success">Seleccionado: {cliente.nombre} {cliente.apellido ?? ''}</p>}
  </>
);

function isBotonCrearDeshabilitado(params: {
  servicioSeleccionado?: { id: number; nombre: string; precio: number };
  barberoSeleccionado?: { id: number; nombre: string; apellido: string };
  hora: string | null;
  tipoCliente: TipoCliente;
  cliente: ClienteAdministrativoDTO | null;
  nombreInvitado: string;
  telefonoInvitado: string;
}): boolean {
  const { servicioSeleccionado, barberoSeleccionado, hora, tipoCliente, cliente, nombreInvitado, telefonoInvitado } = params;
  if (!servicioSeleccionado || !barberoSeleccionado || !hora) return true;
  if (tipoCliente === 'registrado') return !cliente;
  return !nombreInvitado.trim() || !telefonoInvitado.trim();
}

interface ServicioYBarberoCardProps {
  cargandoServicios: boolean;
  servicios: { id: number; nombre: string; precio: number; estado: string; duracionMinutos: number }[];
  servicioId: number | null;
  onSeleccionarServicio: (id: number) => void;
  errorServicios: unknown;
  barberoId: number | null;
  onSeleccionarBarbero: (id: number) => void;
  consultaBarberos: {
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    data?: { id: number; nombre: string; apellido: string }[];
  };
  servicioSeleccionado?: { id: number; nombre: string; duracionMinutos: number };
}

const ServicioYBarberoCard: React.FC<ServicioYBarberoCardProps> = ({
  cargandoServicios,
  servicios,
  servicioId,
  onSeleccionarServicio,
  errorServicios,
  barberoId,
  onSeleccionarBarbero,
  consultaBarberos,
  servicioSeleccionado,
}) => {
  const isBarberoDisabled = !servicioId || consultaBarberos.isLoading || consultaBarberos.isError;
  const barberoPlaceholder = consultaBarberos.isLoading ? 'Cargando barberos...' : 'Selecciona un barbero';

  return (
    <section className="card card-surface border-0 shadow-sm">
      <div className="card-body p-3 p-md-4">
        <h2 className="h5 fw-bold mb-3">1. Servicio y barbero</h2>
        <label className="form-label fw-semibold" htmlFor="reserva-servicio">Servicio</label>
        {cargandoServicios ? (
          <output className="text-surface-muted d-block">Cargando servicios...</output>
        ) : (
          <select id="reserva-servicio" className="form-select mb-3" value={servicioId ?? ''} onChange={(event) => onSeleccionarServicio(Number(event.target.value))}>
            <option value="">Selecciona un servicio</option>
            {servicios.filter((servicio) => servicio.estado === 'ACTIVO').map((servicio) => (
              <option key={servicio.id} value={servicio.id}>{servicio.nombre} · {formatearPrecio(servicio.precio)}</option>
            ))}
          </select>
        )}
        {Boolean(errorServicios) && <ErrorMessage message={mapApiError(errorServicios)} />}

        <label className="form-label fw-semibold" htmlFor="reserva-barbero">Barbero</label>
        <select id="reserva-barbero" className="form-select" value={barberoId ?? ''} disabled={isBarberoDisabled} onChange={(event) => onSeleccionarBarbero(Number(event.target.value))}>
          <option value="">{barberoPlaceholder}</option>
          {(consultaBarberos.data ?? []).map((barbero) => (
            <option key={barbero.id} value={barbero.id}>{barbero.nombre} {barbero.apellido}</option>
          ))}
        </select>
        {consultaBarberos.isError && <div className="mt-2"><ErrorMessage message={mapApiError(consultaBarberos.error)} /></div>}
        {servicioSeleccionado && <p className="small text-surface-muted mt-2 mb-0">Duración: {servicioSeleccionado.duracionMinutos} minutos.</p>}
      </div>
    </section>
  );
};

interface FechaYHoraCardProps {
  fecha: string;
  minimo: string;
  maximo: string;
  onCambiarFecha: (fecha: string) => void;
  barberoSeleccionado?: unknown;
  disponibilidad: {
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    isFetching: boolean;
    refetch: () => void;
  };
  horasDisponibles: { startTime: string; endTime: string; available: boolean }[];
  horaSeleccionada: string | null;
  onSeleccionarHora: (hora: string) => void;
}

const FechaYHoraCard: React.FC<FechaYHoraCardProps> = ({
  fecha,
  minimo,
  maximo,
  onCambiarFecha,
  barberoSeleccionado,
  disponibilidad,
  horasDisponibles,
  horaSeleccionada,
  onSeleccionarHora,
}) => (
  <section className="card card-surface border-0 shadow-sm mt-3">
    <div className="card-body p-3 p-md-4">
      <h2 className="h5 fw-bold mb-3">2. Fecha y hora</h2>
      <label htmlFor="reserva-fecha-admin" className="form-label fw-semibold">Fecha (próximos 30 días)</label>
      <input
        id="reserva-fecha-admin"
        type="date"
        className="form-control mb-3"
        min={minimo}
        max={maximo}
        value={fecha}
        style={{ cursor: 'pointer' }}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker?.();
          } catch {
            // Fallback
          }
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== 'Escape') {
            e.preventDefault();
          }
        }}
        onChange={(event) => onCambiarFecha(event.target.value)}
      />

      <HorariosDisponiblesSelector
        barberoSeleccionado={barberoSeleccionado}
        isLoading={disponibilidad.isLoading}
        isError={disponibilidad.isError}
        error={disponibilidad.error}
        isFetching={disponibilidad.isFetching}
        onRefetch={() => {
          disponibilidad.refetch();
        }}
        horasDisponibles={horasDisponibles}
        horaSeleccionada={horaSeleccionada}
        onSeleccionarHora={onSeleccionarHora}
      />
    </div>
  </section>
);

interface ResumenReservaCardProps {
  servicioSeleccionado?: { id: number; nombre: string; precio: number };
  barberoSeleccionado?: { id: number; nombre: string; apellido: string };
  fecha: string;
  hora: string | null;
  errorAccion: string | null;
  isPending: boolean;
  onCrear: () => void;
  tipoCliente: TipoCliente;
  cliente: ClienteAdministrativoDTO | null;
  nombreInvitado: string;
  telefonoInvitado: string;
}

const ResumenReservaCard: React.FC<ResumenReservaCardProps> = ({
  servicioSeleccionado,
  barberoSeleccionado,
  fecha,
  hora,
  errorAccion,
  isPending,
  onCrear,
  tipoCliente,
  cliente,
  nombreInvitado,
  telefonoInvitado,
}) => {
  const deshabilitado = isBotonCrearDeshabilitado({
    servicioSeleccionado,
    barberoSeleccionado,
    hora,
    tipoCliente,
    cliente,
    nombreInvitado,
    telefonoInvitado,
  });

  const nombreServicio = servicioSeleccionado?.nombre ?? 'Sin servicio';
  const nombreBarbero = barberoSeleccionado ? `${barberoSeleccionado.nombre} ${barberoSeleccionado.apellido}` : 'Sin barbero';

  return (
    <>
      <hr />
      <h3 className="h6 fw-bold">Resumen</h3>
      <p className="small text-surface-muted mb-1">{nombreServicio} · {nombreBarbero}</p>
      <p className="small text-surface-muted">{fecha}{hora ? ` · ${hora}` : ''}</p>
      {servicioSeleccionado && <p className="fw-semibold">{formatearPrecio(servicioSeleccionado.precio)}</p>}
      {errorAccion && <div className="mb-3"><ErrorMessage message={errorAccion} /></div>}
      <Button
        type="button"
        className="w-100"
        isLoading={isPending}
        loadingText="Creando reserva..."
        disabled={deshabilitado}
        onClick={onCrear}
      >
        Crear reserva
      </Button>
    </>
  );
};

export default function CrearReservaAdministrativaPage() {
  const { data: servicios = [], isLoading: cargandoServicios, error: errorServicios } = useServiciosCatalogo();
  const [servicioId, setServicioId] = useState<number | null>(null);
  const [barberoId, setBarberoId] = useState<number | null>(null);
  const [fecha, setFecha] = useState(() => fechaISO(new Date()));
  const [hora, setHora] = useState<string | null>(null);
  const [tipoCliente, setTipoCliente] = useState<TipoCliente>('registrado');
  const [busquedaCliente, setBusquedaCliente] = useState('');
  const [consultarClientes, setConsultarClientes] = useState(false);
  const [cliente, setCliente] = useState<ClienteAdministrativoDTO | null>(null);
  const [nombreInvitado, setNombreInvitado] = useState('');
  const [apellidoInvitado, setApellidoInvitado] = useState('');
  const [telefonoInvitado, setTelefonoInvitado] = useState('');
  const [emailInvitado, setEmailInvitado] = useState('');
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [creada, setCreada] = useState<Awaited<ReturnType<typeof reservasService.crearReservaAdministrativa>> | null>(null);
  const crearReserva = useCrearReservaAdministrativa();
  const emailInvitadoInvalido = Boolean(
    emailInvitado.trim() && !/^[^@\s]+@[^@\s.]+\.[^@\s]+$/.test(emailInvitado.trim()),
  );
  const servicioSeleccionado = servicios.find((servicio) => servicio.id === servicioId);
  const consultaBarberos = useQuery({
    queryKey: reservasKeys.barberosPorServicio(servicioId ?? 0),
    queryFn: () => reservasService.obtenerBarberosPorServicio(servicioId!),
    enabled: servicioId !== null,
    staleTime: 30_000,
  });
  const barberoSeleccionado = (consultaBarberos.data ?? []).find((barbero) => barbero.id === barberoId);
  const filtro = servicioSeleccionado && barberoSeleccionado && fecha
    ? { servicioId: servicioSeleccionado.id, barberoId: barberoSeleccionado.id, fecha, incluirEnCurso: true }
    : undefined;
  const disponibilidad = useDisponibilidadReserva(filtro);
  const horasDisponibles = useMemo(() => {
    const ahoraBogota = obtenerFechaHoraBogota();
    return (
      disponibilidad.data?.slots.filter(
        (slot) => slot.available && (!fecha || !esFranjaPasada(fecha, slot.startTime, ahoraBogota)),
      ) ?? []
    );
  }, [disponibilidad.data, fecha]);
  const clientes = useBuscarClientesAdministrativos(
    busquedaCliente.trim(),
    consultarClientes && busquedaCliente.trim().length >= 3,
  );

  const seleccionarServicio = (id: number) => {
    setServicioId(id);
    setBarberoId(null);
    setHora(null);
    setCreada(null);
    setErrorAccion(null);
  };

  const seleccionarBarbero = (id: number) => {
    setBarberoId(id);
    setHora(null);
    setCreada(null);
    setErrorAccion(null);
  };

  const cambiarFecha = (valor: string) => {
    setFecha(valor);
    setHora(null);
    setCreada(null);
  };

  const crear = async () => {
    const validacion = validarYConstruirPayload({
      servicioSeleccionado,
      barberoSeleccionado,
      fecha,
      hora,
      tipoCliente,
      cliente,
      nombreInvitado,
      apellidoInvitado,
      telefonoInvitado,
      emailInvitado,
      emailInvitadoInvalido,
    });

    if (validacion.error) {
      setErrorAccion(validacion.error);
      return;
    }

    setErrorAccion(null);
    try {
      const resultado = await crearReserva.mutateAsync(validacion.datos);
      setCreada(resultado);
    } catch (error: unknown) {
      setErrorAccion(mapApiError(error));
    }
  };

  const minimo = fechaISO(new Date());
  const maximo = useMemo(() => {
    const limite = new Date();
    limite.setDate(limite.getDate() + 30);
    return fechaISO(limite);
  }, []);

  return (
    <main className="container-fluid p-3 p-md-4" style={{ maxWidth: 1180 }}>
      <header className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <span className="text-eyebrow d-block mb-2">GESTIÓN / RESERVAS</span>
          <h1 className="h2 fw-bold mb-1">Crear reserva para un cliente</h1>
          <p className="text-surface-muted mb-0">Selecciona servicio, barbero, fecha y una franja disponible.</p>
        </div>
        <BackLink to="/reservas">Volver a reservas</BackLink>
      </header>

      {creada ? (
        <ReservaCreadaAlert
          creada={creada}
          onReset={() => {
            setCreada(null);
            setHora(null);
            setCliente(null);
          }}
        />
      ) : (
        <div className="row g-4">
          <div className="col-12 col-lg-7">
            <ServicioYBarberoCard
              cargandoServicios={cargandoServicios}
              servicios={servicios}
              servicioId={servicioId}
              onSeleccionarServicio={seleccionarServicio}
              errorServicios={errorServicios}
              barberoId={barberoId}
              onSeleccionarBarbero={seleccionarBarbero}
              consultaBarberos={consultaBarberos}
              servicioSeleccionado={servicioSeleccionado}
            />

            <FechaYHoraCard
              fecha={fecha}
              minimo={minimo}
              maximo={maximo}
              onCambiarFecha={cambiarFecha}
              barberoSeleccionado={barberoSeleccionado}
              disponibilidad={disponibilidad}
              horasDisponibles={horasDisponibles}
              horaSeleccionada={hora}
              onSeleccionarHora={setHora}
            />
          </div>

          <div className="col-12 col-lg-5">
            <section className="card card-surface border-0 shadow-sm">
              <div className="card-body p-3 p-md-4">
                <h2 className="h5 fw-bold mb-3">3. Cliente</h2>
                <fieldset className="btn-group w-100 mb-3 border-0 p-0 m-0" aria-label="Tipo de cliente">
                  <button type="button" className={`btn ${tipoCliente === 'registrado' ? 'btn-primary' : 'btn-outline-primary'}`} aria-pressed={tipoCliente === 'registrado'} onClick={() => { setTipoCliente('registrado'); setCliente(null); setErrorAccion(null); }}>Cliente registrado</button>
                  <button type="button" className={`btn ${tipoCliente === 'invitado' ? 'btn-primary' : 'btn-outline-primary'}`} aria-pressed={tipoCliente === 'invitado'} onClick={() => { setTipoCliente('invitado'); setCliente(null); setErrorAccion(null); }}>Invitado</button>
                </fieldset>

                {tipoCliente === 'registrado' ? (
                  <ClienteRegistradoForm
                    busquedaCliente={busquedaCliente}
                    setBusquedaCliente={setBusquedaCliente}
                    setConsultarClientes={setConsultarClientes}
                    cliente={cliente}
                    setCliente={setCliente}
                    clientes={clientes}
                  />
                ) : (
                  <ClienteInvitadoForm
                    nombreInvitado={nombreInvitado}
                    setNombreInvitado={setNombreInvitado}
                    apellidoInvitado={apellidoInvitado}
                    setApellidoInvitado={setApellidoInvitado}
                    telefonoInvitado={telefonoInvitado}
                    setTelefonoInvitado={setTelefonoInvitado}
                    emailInvitado={emailInvitado}
                    setEmailInvitado={setEmailInvitado}
                    emailInvitadoInvalido={emailInvitadoInvalido}
                    setErrorAccion={setErrorAccion}
                  />
                )}

                <ResumenReservaCard
                  servicioSeleccionado={servicioSeleccionado}
                  barberoSeleccionado={barberoSeleccionado}
                  fecha={fecha}
                  hora={hora}
                  errorAccion={errorAccion}
                  isPending={crearReserva.isPending}
                  onCrear={() => {
                    crear().catch(() => {});
                  }}
                  tipoCliente={tipoCliente}
                  cliente={cliente}
                  nombreInvitado={nombreInvitado}
                  telefonoInvitado={telefonoInvitado}
                />
              </div>
            </section>
          </div>
        </div>
      )}
    </main>
  );
}
