import { useMemo, useState, type SyntheticEvent } from 'react';
import { CalendarDays, Check, Pencil, Percent, Plus, Scissors, Package, X } from 'lucide-react';
import { useProductosGestion } from '../../productos/api/productos.facade';
import { useServiciosGestion } from '../../servicios/api/servicios.facade';
import {
  useActualizarDescuento,
  useCambiarEstadoDescuento,
  useCrearDescuento,
  useDescuentosGestion,
} from '../api/descuentos.facade';
import type { DiaSemanaDescuento, TipoDescuento } from '../api/descuentos.dto';
import { mapApiError } from '../../../shared/lib/mapApiError';
import { useConfirm } from '../../../shared/contexts/ConfirmContext';
import { useToastContext } from '../../../shared/ui/ToastContext';
import './DescuentosPage.css';

const DIAS: { value: DiaSemanaDescuento; label: string; corto: string }[] = [
  { value: 'MONDAY', label: 'Lunes', corto: 'Lun' },
  { value: 'TUESDAY', label: 'Martes', corto: 'Mar' },
  { value: 'WEDNESDAY', label: 'Miércoles', corto: 'Mié' },
  { value: 'THURSDAY', label: 'Jueves', corto: 'Jue' },
  { value: 'FRIDAY', label: 'Viernes', corto: 'Vie' },
  { value: 'SATURDAY', label: 'Sábado', corto: 'Sáb' },
  { value: 'SUNDAY', label: 'Domingo', corto: 'Dom' },
];

interface FormularioDescuento {
  id?: number;
  tipo: TipoDescuento;
  elementoId: string;
  porcentaje: string;
  diasSemana: DiaSemanaDescuento[];
}

const formularioVacio = (): FormularioDescuento => ({
  tipo: 'SERVICIO',
  elementoId: '',
  porcentaje: '',
  diasSemana: [],
});

export default function DescuentosPage() {
  const [formulario, setFormulario] = useState<FormularioDescuento | null>(null);
  const [errorFormulario, setErrorFormulario] = useState<string | null>(null);
  const { data: lista, isLoading, error, refetch } = useDescuentosGestion();
  const { data: productos = [], isLoading: cargandoProductos } = useProductosGestion();
  const { data: servicios = [], isLoading: cargandoServicios } = useServiciosGestion();
  const crearDescuento = useCrearDescuento();
  const actualizarDescuento = useActualizarDescuento();
  const cambiarEstado = useCambiarEstadoDescuento();
  const confirm = useConfirm();
  const { showToast } = useToastContext();

  const descuentos = lista?.descuentos ?? [];
  const activos = descuentos.filter((descuento) => descuento.activo).length;
  const opcionesElemento = useMemo(
    () =>
      formulario?.tipo === 'PRODUCTO'
        ? productos.map((producto) => ({ id: producto.id, nombre: producto.nombre }))
        : servicios.map((servicio) => ({ id: servicio.id, nombre: servicio.nombre })),
    [formulario?.tipo, productos, servicios]
  );

  const iniciarCreacion = () => {
    setErrorFormulario(null);
    setFormulario(formularioVacio());
  };

  const iniciarEdicion = (descuento: (typeof descuentos)[number]) => {
    setErrorFormulario(null);
    setFormulario({
      id: descuento.id,
      tipo: descuento.tipo,
      elementoId: String(descuento.elemento.id),
      porcentaje: String(descuento.porcentaje),
      diasSemana: descuento.diasSemana,
    });
  };

  const alternarDia = (dia: DiaSemanaDescuento) => {
    setFormulario((actual) => {
      if (!actual) return actual;
      const diasSemana = actual.diasSemana.includes(dia)
        ? actual.diasSemana.filter((seleccionado) => seleccionado !== dia)
        : [...actual.diasSemana, dia];
      return { ...actual, diasSemana };
    });
  };

  const guardar = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formulario) return;
    setErrorFormulario(null);

    const porcentajeTexto = formulario.porcentaje.trim();
    const porcentaje = Number(porcentajeTexto);
    if (!/^\d+(\.\d{1,2})?$/.test(porcentajeTexto) || porcentaje < 1 || porcentaje > 99) {
      setErrorFormulario('Ingresa un porcentaje entre 1 y 99, con máximo dos decimales.');
      return;
    }
    if (formulario.diasSemana.length === 0) {
      setErrorFormulario('Selecciona al menos un día de aplicación.');
      return;
    }
    if (!formulario.id && !formulario.elementoId) {
      setErrorFormulario('Selecciona el producto o servicio al que se aplicará.');
      return;
    }

    try {
      if (formulario.id) {
        await actualizarDescuento.mutateAsync({
          id: formulario.id,
          datos: { porcentaje, diasSemana: formulario.diasSemana },
        });
        showToast('success', 'Descuento actualizado correctamente.');
      } else {
        await crearDescuento.mutateAsync({
          tipo: formulario.tipo,
          elementoId: Number(formulario.elementoId),
          porcentaje,
          diasSemana: formulario.diasSemana,
        });
        showToast('success', 'Descuento creado. Actívalo cuando quieras publicarlo.');
      }
      setFormulario(null);
    } catch (err: unknown) {
      const mensaje = mapApiError(err);
      setErrorFormulario(mensaje);
      showToast('danger', mensaje);
    }
  };

  const gestionarEstado = async (descuento: (typeof descuentos)[number]) => {
    const nuevoEstado = !descuento.activo;
    const yaExisteActivoParaElemento = nuevoEstado && descuentos.some(
      (otro) =>
        otro.id !== descuento.id &&
        otro.activo &&
        otro.tipo === descuento.tipo &&
        otro.elemento.id === descuento.elemento.id,
    );
    if (yaExisteActivoParaElemento) {
      showToast(
        'warning',
        'Este elemento ya tiene un descuento activo. Desactívalo antes de activar otro.',
      );
      return;
    }
    const confirmado = await confirm({
      title: nuevoEstado ? '¿Activar descuento?' : '¿Desactivar descuento?',
      message: nuevoEstado
        ? `El precio promocional de “${descuento.elemento.nombre}” se mostrará en los días configurados.`
        : `“${descuento.elemento.nombre}” dejará de mostrar su precio promocional.`,
      variant: nuevoEstado ? 'primary' : 'warning',
      confirmLabel: nuevoEstado ? 'Activar descuento' : 'Desactivar',
    });
    if (!confirmado) return;

    try {
      await cambiarEstado.mutateAsync({ id: descuento.id, activo: nuevoEstado });
      showToast('success', nuevoEstado ? 'Descuento activado.' : 'Descuento desactivado.');
    } catch (err: unknown) {
      showToast('danger', mapApiError(err));
    }
  };

  const enviando = crearDescuento.isPending || actualizarDescuento.isPending;

  return (
    <main className="discounts-page">
      <header className="discounts-page__hero p-4 p-lg-5 mb-4">
        <div className="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-4">
          <div>
            <span className="badge bg-primary-subtle text-primary mb-2">
              <Percent size={14} className="me-1" />
              Promociones del negocio
            </span>
            <h1 className="h2 fw-bold mb-2">Descuentos</h1>
            <p className="text-surface-muted mb-0" style={{ maxWidth: 650 }}>
              Configura promociones para productos y servicios. Puedes guardar varias por elemento, pero solo una puede estar activa a la vez.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <div className="discounts-page__metric">
              <span className="small text-surface-muted d-block">Configurados</span>
              <strong className="fs-5">{lista?.total ?? descuentos.length}</strong>
            </div>
            <div className="discounts-page__metric">
              <span className="small text-surface-muted d-block">Activos</span>
              <strong className="fs-5 text-success">{activos}</strong>
            </div>
            <button type="button" className="btn btn-primary align-self-center" onClick={iniciarCreacion}>
              <Plus size={17} className="me-1" />
              Nuevo descuento
            </button>
          </div>
        </div>
      </header>

      {formulario && (
        <section className="discounts-page__form p-3 p-lg-4 mb-4" aria-labelledby="form-descuento-title">
          <div className="d-flex align-items-start justify-content-between gap-3 mb-3">
            <div>
              <h2 id="form-descuento-title" className="h5 fw-bold mb-1">
                {formulario.id ? 'Editar descuento' : 'Crear descuento'}
              </h2>
              <p className="small text-surface-muted mb-0">
                {formulario.id
                  ? 'Puedes cambiar el porcentaje y los días. El elemento asociado se conserva.'
                  : 'El descuento se guardará inactivo. Luego podrás activarlo desde el listado.'}
              </p>
            </div>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setFormulario(null)} aria-label="Cerrar formulario">
              <X size={16} />
            </button>
          </div>

          <form onSubmit={(event) => void guardar(event)}>
            <div className="row g-3">
              <div className="col-12 col-md-4">
                <label className="form-label fw-semibold" htmlFor="descuento-tipo">Aplicar a</label>
                <select
                  id="descuento-tipo"
                  className="form-select"
                  value={formulario.tipo}
                  disabled={Boolean(formulario.id)}
                  onChange={(event) =>
                    setFormulario({
                      ...formulario,
                      tipo: event.target.value as TipoDescuento,
                      elementoId: '',
                    })
                  }
                >
                  <option value="SERVICIO">Servicio</option>
                  <option value="PRODUCTO">Producto</option>
                </select>
              </div>

              <div className="col-12 col-md-5">
                <label className="form-label fw-semibold" htmlFor="descuento-elemento">Elemento</label>
                <select
                  id="descuento-elemento"
                  className="form-select"
                  value={formulario.elementoId}
                  disabled={Boolean(formulario.id) || cargandoProductos || cargandoServicios}
                  onChange={(event) => setFormulario({ ...formulario, elementoId: event.target.value })}
                  required={!formulario.id}
                >
                  <option value="">Selecciona un elemento</option>
                  {opcionesElemento.map((elemento) => (
                    <option key={elemento.id} value={elemento.id}>{elemento.nombre}</option>
                  ))}
                </select>
                {formulario.id && <div className="form-text">{descuentos.find((d) => d.id === formulario.id)?.elemento.nombre}</div>}
              </div>

              <div className="col-12 col-md-3">
                <label className="form-label fw-semibold" htmlFor="descuento-porcentaje">Porcentaje</label>
                <div className="input-group">
                  <input
                    id="descuento-porcentaje"
                    className="form-control"
                    type="number"
                    min="1"
                    max="99"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="10"
                    value={formulario.porcentaje}
                    onChange={(event) => setFormulario({ ...formulario, porcentaje: event.target.value })}
                    required
                  />
                  <span className="input-group-text">%</span>
                </div>
              </div>

              <div className="col-12">
                <span className="form-label fw-semibold d-block">Días de aplicación</span>
                <fieldset className="border-0 p-0 d-flex flex-wrap gap-2" aria-label="Días en los que aplica el descuento">
                  {DIAS.map((dia) => {
                    const seleccionado = formulario.diasSemana.includes(dia.value);
                    return (
                      <button
                        key={dia.value}
                        type="button"
                        className={`discounts-page__day btn btn-sm ${seleccionado ? 'btn-primary' : 'btn-outline-secondary'}`}
                        aria-pressed={seleccionado}
                        title={dia.label}
                        onClick={() => alternarDia(dia.value)}
                      >
                        {seleccionado && <Check size={13} className="me-1" />}
                        {dia.corto}
                      </button>
                    );
                  })}
                </fieldset>
              </div>
            </div>

            {errorFormulario && <div className="alert alert-danger py-2 mt-3 mb-0" role="alert">{errorFormulario}</div>}

            <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">
              <button type="button" className="btn btn-outline-secondary" onClick={() => setFormulario(null)}>Cancelar</button>
              <button type="submit" className="btn btn-primary" disabled={enviando}>
                {(() => {
                  if (enviando) return 'Guardando…';
                  return formulario.id ? 'Guardar cambios' : 'Crear descuento';
                })()}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card card-surface border-0 shadow-sm">
        <div className="card-body p-0">
          {isLoading && (
            <div className="py-5 text-center text-surface-muted">Cargando descuentos…</div>
          )}
          {!isLoading && Boolean(error) && (
            <div className="p-4">
              <div className="alert alert-warning mb-3" role="alert">
                No fue posible cargar los descuentos. Verifica tu conexión e inténtalo de nuevo.
              </div>
              <button type="button" className="btn btn-outline-primary" onClick={() => void refetch()}>Reintentar</button>
            </div>
          )}
          {!isLoading && !error && descuentos.length === 0 && (
            <div className="text-center p-5">
              <div className="rounded-circle bg-primary-subtle text-primary d-inline-flex align-items-center justify-content-center mb-3" style={{ width: 56, height: 56 }}>
                <Percent size={25} />
              </div>
              <h2 className="h5 fw-bold">Aún no hay descuentos</h2>
              <p className="text-surface-muted mb-3">Crea una promoción para un producto o servicio y elige los días en que estará disponible.</p>
              <button type="button" className="btn btn-primary" onClick={iniciarCreacion}><Plus size={16} className="me-1" />Crear primer descuento</button>
            </div>
          )}
          {!isLoading && !error && descuentos.length > 0 && (
            <div className="table-responsive">
              <table className="table discounts-page__table align-middle mb-0">
                <thead>
                  <tr>
                    <th className="ps-4 py-3">Elemento</th>
                    <th className="py-3">Descuento</th>
                    <th className="py-3">Días</th>
                    <th className="py-3">Estado</th>
                    <th className="text-end pe-4 py-3">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {descuentos.map((descuento) => (
                    <tr key={descuento.id}>
                      <td className="ps-4 py-3">
                        <div className="d-flex align-items-center gap-3">
                          <span className="rounded-3 bg-body-tertiary p-2 text-primary">
                            {descuento.tipo === 'PRODUCTO' ? <Package size={18} /> : <Scissors size={18} />}
                          </span>
                          <span>
                            <strong className="d-block">{descuento.elemento.nombre}</strong>
                            <span className="small text-surface-muted">{descuento.tipo === 'PRODUCTO' ? 'Producto' : 'Servicio'}</span>
                          </span>
                        </div>
                      </td>
                      <td className="py-3"><strong className="fs-5 text-primary">{descuento.porcentaje}%</strong></td>
                      <td className="py-3">
                        <span className="d-inline-flex align-items-center gap-1 text-surface-muted">
                          <CalendarDays size={15} />
                          {descuento.diasSemana.map((dia) => DIAS.find((d) => d.value === dia)?.corto ?? dia).join(', ')}
                        </span>
                      </td>
                      <td className="py-3">
                        <span className={`badge rounded-pill ${descuento.activo ? 'text-bg-success' : 'text-bg-secondary'}`}>
                          {descuento.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="text-end pe-4 py-3">
                        <div className="d-inline-flex flex-wrap justify-content-end gap-2">
                          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => iniciarEdicion(descuento)}>
                            <Pencil size={14} className="me-1" />Editar
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${descuento.activo ? 'btn-outline-danger' : 'btn-outline-success'}`}
                            disabled={cambiarEstado.isPending}
                            onClick={() => void gestionarEstado(descuento)}
                          >
                            {descuento.activo ? 'Desactivar' : 'Activar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
