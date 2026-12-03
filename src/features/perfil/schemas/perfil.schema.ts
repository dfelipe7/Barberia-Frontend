import { z } from 'zod';
import {
  apellidoPersonaSchema,
  emailSchema,
  nombrePersonaSchema,
} from '../../../shared/schemas/comunes.schema';

export const miPerfilSchema = z.object({
  nombre: nombrePersonaSchema,
  apellido: apellidoPersonaSchema,
  email: emailSchema,
  telefono: z
    .string()
    .trim()
    .refine((val) => val.length === 0 || /^\+?\d{7,15}$/.test(val), {
      message: 'El teléfono debe tener entre 7 y 15 dígitos (opcionalmente un + al inicio, sin espacios).',
    }),
});

export type MiPerfilFormValues = z.infer<typeof miPerfilSchema>;
