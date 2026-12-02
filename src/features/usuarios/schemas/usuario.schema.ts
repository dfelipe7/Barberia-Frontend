import { z } from 'zod';
import {
  MAX_NOMBRE_APELLIDO,
  REGEX_SOLO_LETRAS,
  apellidoPersonaSchema,
  emailSchema,
  nombrePersonaSchema,
  porcentajeComisionSchema,
  telefonoSchema,
} from '../../../shared/schemas/comunes.schema';

export const crearAdministradorSchema = z.object({
  nombre: nombrePersonaSchema,
  apellido: z
    .string()
    .trim()
    .max(MAX_NOMBRE_APELLIDO, `El apellido no puede tener más de ${MAX_NOMBRE_APELLIDO} caracteres.`)
    .refine((val) => val.length === 0 || REGEX_SOLO_LETRAS.test(val), {
      message: 'El apellido solo puede contener letras y espacios.',
    }),
  email: emailSchema,
});

export type CrearAdministradorFormValues = z.infer<typeof crearAdministradorSchema>;

export const editarUsuarioSchema = z
  .object({
    nombre: nombrePersonaSchema,
    apellido: apellidoPersonaSchema,
    email: emailSchema,
    telefono: z.string(),
    porcentajeComision: porcentajeComisionSchema,
    esAdministrador: z.boolean(),
    esBarbero: z.boolean(),
  })
  .refine(
    (data) => {
      if (data.esBarbero) {
        return /^\+?\d{7,15}$/.test(data.telefono.trim());
      }
      return true;
    },
    {
      message: 'El teléfono debe tener entre 7 y 15 dígitos (opcionalmente un + al inicio, sin espacios).',
      path: ['telefono'],
    },
  );

export type EditarUsuarioFormValues = z.infer<typeof editarUsuarioSchema>;

export const configurarBarberoSchema = z.object({
  telefono: telefonoSchema,
  porcentajeComision: z
    .number({ message: 'La comisión debe ser un número' })
    .min(0, 'La comisión mínima es 0%')
    .max(100, 'La comisión no puede superar el 100%'),
});

export type ConfigurarBarberoFormValues = z.infer<typeof configurarBarberoSchema>;
