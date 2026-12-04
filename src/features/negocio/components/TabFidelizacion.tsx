import React, { useState } from 'react';
import { Award, Gift, Save, Trash2, AlertCircle } from 'lucide-react';
import {
  useConfiguracionFidelizacion,
  useGuardarConfiguracionFidelizacion,
} from '../../fidelizacion/api/fidelizacion.facade';
import type { ConfiguracionFidelizacionDTO } from '../../fidelizacion/api/fidelizacion.dto';
import { useTenantBrand } from '../../negocio/context/TenantBrandContext';
import { useToastContext } from '../../../shared/ui/ToastContext';
import { mapApiError } from '../../../shared/lib/mapApiError';
import KyriosSpinner from '../../../shared/ui/KyriosSpinner';
import '../../reservas/pages/ClientePortalPage.css';

interface FormularioFidelizacionProps {
  inicial: ConfiguracionFidelizacionDTO;
}

const FormularioFidelizacion: React.FC<FormularioFidelizacionProps> = ({ inicial }) => {
  const { showToast } = useToastContext();
  const { nombreNegocio } = useTenantBrand();
  const guardarMutation = useGuardarConfiguracionFidelizacion();

  const [metaTexto, setMetaTexto] = useState<string>(String(inicial.meta));
  const [premiosPorPosicion, setPremiosPorPosicion] = useState<Record<number, string>>(() => {
    const mapa: Record<number, string> = {};
    for (const h of inicial.hitos) {
      mapa[h.posicion] = h.descripcion;
    }
    return mapa;
  });
  const [selloActivo, setSelloActivo] = useState<number | null>(
    inicial.hitos[0]?.posicion ?? inicial.meta ?? 10,
  );
  const [textoEditor, setTextoEditor] = useState<string>(() => {
    const pos = inicial.hitos[0]?.posicion ?? inicial.meta ?? 10;
    return inicial.hitos.find((h) => h.posicion === pos)?.descripcion ?? '';
  });
  const [errorForm, setErrorForm] = useState<string | null>(null);

  const metaNumero = Number.parseInt(metaTexto, 10);
  const metaValida = Number.isInteger(metaNumero) && metaNumero >= 1 && metaNumero <= 100;
  const totalSellos = metaValida ? metaNumero : 10;

  const seleccionarSello = (posicion: number) => {
    setSelloActivo(posicion);
    setTextoEditor(premiosPorPosicion[posicion] ?? '');
    setErrorForm(null);
  };

  const quitarPremioSello = (posicion: number) => {
    setErrorForm(null);
    setPremiosPorPosicion((prev) => {
      const copia = { ...prev };
      delete copia[posicion];
      return copia;
    });
    if (selloActivo === posicion) {
      setTextoEditor('');
    }
  };

  const hitosOrdenados = Object.entries(premiosPorPosicion)
    .map(([posStr, desc]) => ({
      posicion: Number(posStr),
      descripcion: desc.trim(),
    }))
    .filter((h) => h.posicion >= 1 && h.posicion <= totalSellos && h.descripcion.length > 0)
    .sort((a, b) => a.posicion - b.posicion);

  const handleGuardarConfiguracion = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorForm(null);

    if (!metaValida) {
      setErrorForm('La cantidad de sellos debe ser un número entero entre 1 y 100.');
      return;
    }

    try {
      await guardarMutation.mutateAsync({
        meta: metaNumero,
        hitos: hitosOrdenados,
      });
      showToast('success', 'Tarjeta de fidelización guardada correctamente.');
    } catch (err) {
      const msg = mapApiError(err);
      setErrorForm(msg);
      showToast('danger', msg);
    }
  };

  const unidadPremio = hitosOrdenados.length === 1 ? 'premio configurado' : 'premios configurados';
  const resumenHitos =
    hitosOrdenados.length === 0
      ? 'Toca cualquier sello para asignarle un premio.'
      : `${hitosOrdenados.length} ${unidadPremio} · Toca cualquier sello para ver o editar su premio abajo.`;

  return (
    <form onSubmit={(e) => void handleGuardarConfiguracion(e)} className="d-flex flex-column gap-4">
      {errorForm && (
        <div className="alert alert-danger d-flex align-items-center gap-2 py-2 mb-0" role="alert">
          <AlertCircle size={16} />
          <span>{errorForm}</span>
        </div>
      )}

      {/* Control superior de cantidad de sellos */}
      <div className="fidelizacion-staff-page__panel p-3 p-lg-4">
        <div className="row g-3 align-items-end justify-content-between">
          <div className="col-12 col-md-7">
            <h2 className="h5 fw-bold mb-1">Diseña tu tarjeta de sellos</h2>
            <p className="text-surface-muted small mb-0">
              Haz clic sobre cualquier círculo de la tarjeta para asignar o editar el premio que gana
              el cliente al llegar a ese sello.
            </p>
          </div>
          <div className="col-12 col-md-4">
            <label htmlFor="fidelizacion-meta" className="form-label fw-semibold small mb-1">
              Total de sellos por ciclo (1–100)
            </label>
            <input
              id="fidelizacion-meta"
              type="number"
              min={1}
              max={100}
              className="form-control"
              value={metaTexto}
              onChange={(e) => setMetaTexto(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Tarjeta visual interactiva (estilo Portal Cliente) */}
      <article className="cliente-fidelizacion__card">
        <div className="cliente-fidelizacion__card-top">
          <div>
            <span className="cliente-fidelizacion__brand">{nombreNegocio}</span>
            <p className="cliente-fidelizacion__card-caption mb-0">
              Haz clic en un sello para configurar su premio
            </p>
          </div>
          <span className="cliente-fidelizacion__cycle">{totalSellos} sellos</span>
        </div>

        <ul className="cliente-fidelizacion__stamps list-unstyled m-0 p-0" aria-label="Casillas de la tarjeta">
          {Array.from({ length: totalSellos }, (_, idx) => {
            const pos = idx + 1;
            const premio = premiosPorPosicion[pos]?.trim();
            const seleccionado = selloActivo === pos;
            const tituloSello = premio ? `Sello #${pos}: ${premio}` : `Configurar sello #${pos}`;
            const ariaSello = premio ? `Sello ${pos}: ${premio}` : `Sello ${pos}`;
            return (
              <li key={pos} className="d-contents">
                <button
                  type="button"
                  onClick={() => seleccionarSello(pos)}
                  title={tituloSello}
                  className={
                    'cliente-fidelizacion__stamp border-0 position-relative' +
                    (premio ? ' is-earned' : '')
                  }
                  style={{
                    cursor: 'pointer',
                    outline: seleccionado ? '2px solid #f5d78c' : 'none',
                    outlineOffset: '2px',
                  }}
                  aria-label={ariaSello}
                >
                  {premio ? <Gift size={19} aria-hidden="true" /> : <Award size={19} aria-hidden="true" />}
                  <span
                    style={{
                      position: 'absolute',
                      bottom: '2px',
                      right: '5px',
                      fontSize: '0.62rem',
                      fontWeight: 700,
                      opacity: 0.85,
                    }}
                  >
                    {pos}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <p className="small text-white-50 mb-0 mt-3">
          {resumenHitos}
        </p>
      </article>

      {/* Editor inline del sello seleccionado */}
      {selloActivo !== null && selloActivo <= totalSellos && (
        <section className="fidelizacion-staff-page__panel p-3 p-lg-4" aria-live="polite">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div className="d-flex align-items-center gap-2">
              <Gift size={18} className="text-primary" />
              <h3 className="h6 fw-bold mb-0">Premio para el Sello #{selloActivo}</h3>
            </div>
            {premiosPorPosicion[selloActivo] && (
              <button
                type="button"
                className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                onClick={() => quitarPremioSello(selloActivo)}
              >
                <Trash2 size={14} /> Quitar premio
              </button>
            )}
          </div>

          <div className="row g-2 align-items-center">
            <div className="col-12">
              <input
                type="text"
                maxLength={255}
                className="form-control"
                placeholder={`Ej. Bebida gratis, 20% descuento, Corte gratis (al llegar al sello #${selloActivo})`}
                value={textoEditor}
                onChange={(e) => {
                  const val = e.target.value;
                  setTextoEditor(val);
                  setPremiosPorPosicion((prev) => {
                    const copia = { ...prev };
                    if (val.trim()) {
                      copia[selloActivo] = val;
                    } else {
                      delete copia[selloActivo];
                    }
                    return copia;
                  });
                }}
              />
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2 mt-3">
            <span className="small text-muted">Sugerencias rápidas:</span>
            {['Bebida gratis', '20% de descuento', 'Arreglo de barba', 'Corte gratis'].map(
              (sugerencia) => (
                <button
                  key={sugerencia}
                  type="button"
                  className="btn btn-outline-secondary btn-sm rounded-pill py-0 px-2"
                  style={{ fontSize: '0.78rem' }}
                  onClick={() => {
                    setTextoEditor(sugerencia);
                    setPremiosPorPosicion((prev) => ({ ...prev, [selloActivo]: sugerencia }));
                  }}
                >
                  + {sugerencia}
                </button>
              ),
            )}
          </div>
        </section>
      )}

      <div className="d-flex justify-content-end">
        <button
          type="submit"
          className="btn btn-primary d-inline-flex align-items-center gap-2 px-4"
          disabled={guardarMutation.isPending}
        >
          <Save size={16} />
          {guardarMutation.isPending ? 'Guardando...' : 'Guardar tarjeta'}
        </button>
      </div>
    </form>
  );
};

export const TabFidelizacion: React.FC = () => {
  const consulta = useConfiguracionFidelizacion();

  if (consulta.isLoading) {
    return (
      <div className="fidelizacion-staff-page__panel p-5 text-center">
        <KyriosSpinner />
      </div>
    );
  }

  if (consulta.error || !consulta.data) {
    return (
      <div className="alert alert-warning" role="alert">
        No se pudo cargar la configuración de fidelización. Intenta recargar la página.
      </div>
    );
  }

  return (
    <FormularioFidelizacion
      key={`${consulta.data.meta}-${JSON.stringify(consulta.data.hitos)}`}
      inicial={consulta.data}
    />
  );
};
