import { z } from 'zod';
import {
  apellidoPersonaSchema,
  emailSchema,
  nombrePersonaSchema,
  porcentajeComisionSchema,
  telefonoSchema,
} from '../../../shared/schemas/comunes.schema';

export const crearBarberoSchema = z.object({
  nombre: nombrePersonaSchema,
  apellido: apellidoPersonaSchema,
  email: emailSchema,
  telefono: telefonoSchema,
  porcentajeComision: porcentajeComisionSchema,
});

export type CrearBarberoFormValues = z.infer<typeof crearBarberoSchema>;

export const actualizarComisionSchema = z.object({
  // porcentajeComisionSchema ya incluye .int() desde comunes.schema.ts
  porcentajeComision: porcentajeComisionSchema,
});

export type ActualizarComisionFormValues = z.infer<typeof actualizarComisionSchema>;
