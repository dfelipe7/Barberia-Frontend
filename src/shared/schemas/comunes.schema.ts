import { z } from 'zod';

export const MAX_NOMBRE_APELLIDO = 20;
export const MAX_NOMBRE_CATALOGO = 50;
export const MAX_EMAIL = 60;
export const MAX_TELEFONO = 16;

export const REGEX_SOLO_LETRAS = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/;

export const nombrePersonaSchema = z
  .string()
  .trim()
  .min(2, 'El nombre debe tener al menos 2 caracteres.')
  .max(MAX_NOMBRE_APELLIDO, `El nombre no puede tener más de ${MAX_NOMBRE_APELLIDO} caracteres.`)
  .regex(REGEX_SOLO_LETRAS, 'El nombre solo puede contener letras y espacios.');

export const apellidoPersonaSchema = z
  .string()
  .trim()
  .min(2, 'El apellido debe tener al menos 2 caracteres.')
  .max(MAX_NOMBRE_APELLIDO, `El apellido no puede tener más de ${MAX_NOMBRE_APELLIDO} caracteres.`)
  .regex(REGEX_SOLO_LETRAS, 'El apellido solo puede contener letras y espacios.');

export const porcentajeComisionSchema = z
  .number({ message: 'La comisión debe ser un número' })
  .min(0, 'La comisión mínima es 0%')
  .max(100, 'La comisión máxima es 100%')
  .int('La comisión debe ser un número entero.');

export const emailSchema = z
  .string()
  .trim()
  .max(MAX_EMAIL, `El correo no puede tener más de ${MAX_EMAIL} caracteres.`)
  .pipe(z.email('Ingrese un correo electrónico válido.'));

export const telefonoSchema = z
  .string()
  .trim()
  .regex(
    /^\+?\d{7,15}$/,
    'El teléfono debe tener entre 7 y 15 dígitos (opcionalmente un + al inicio, sin espacios).',
  );
