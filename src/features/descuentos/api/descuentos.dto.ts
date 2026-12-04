export type TipoDescuento = 'PRODUCTO' | 'SERVICIO';
export type DiaSemanaDescuento =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export interface ElementoDescuentoDTO {
  id: number;
  nombre: string;
}

export interface DescuentoDTO {
  id: number;
  tipo: TipoDescuento;
  elemento: ElementoDescuentoDTO;
  porcentaje: number;
  diasSemana: DiaSemanaDescuento[];
  activo: boolean;
  creadoEn: string;
  actualizadoEn: string;
}

export interface ListaDescuentosDTO {
  mensaje: string;
  descuentos: DescuentoDTO[];
  total: number;
}

export interface CrearDescuentoDTO {
  tipo: TipoDescuento;
  elementoId: number;
  porcentaje: number;
  diasSemana: DiaSemanaDescuento[];
}

export interface ActualizarDescuentoDTO {
  porcentaje?: number;
  diasSemana?: DiaSemanaDescuento[];
}

export interface DescuentoRespuestaDTO {
  mensaje: string;
  descuento: DescuentoDTO;
}

export interface EvaluarDescuentosBatchDTO {
  productoIds?: number[];
  servicioIds?: number[];
  fecha?: string;
}

export type EstadoAplicabilidadDescuento =
  | 'APLICADO'
  | 'SIN_DESCUENTO'
  | 'INACTIVO'
  | 'REQUIERE_FECHA'
  | 'NO_APLICA_DIA';

export interface DescuentoAplicableDTO {
  tipo: TipoDescuento;
  elementoId: number;
  nombreElemento: string;
  estado: EstadoAplicabilidadDescuento;
  aplica: boolean;
  proximoDiaAplicable: DiaSemanaDescuento | null;
  diaEvaluado: DiaSemanaDescuento | null;
  zonaHoraria: string;
  porcentajeAplicado: number | null;
  precioOriginal: number;
  precioFinal: number | null;
  descuento: {
    id: number;
    activo: boolean;
    porcentaje: number;
    diasSemana: DiaSemanaDescuento[];
  } | null;
  mensaje: string;
}

export interface DescuentosBatchDTO {
  productos: DescuentoAplicableDTO[];
  servicios: DescuentoAplicableDTO[];
}
