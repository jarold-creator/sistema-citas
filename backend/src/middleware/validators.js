const { body, query, param } = require('express-validator');

const createAppointmentValidation = [
  body('specialistId')
    .isInt({ min: 1 })
    .withMessage('ID de especialista debe ser un número entero positivo'),
  body('serviceId')
    .isInt({ min: 1 })
    .withMessage('ID de servicio debe ser un número entero positivo'),
  body('clientName')
    .trim()
    .notEmpty()
    .withMessage('Nombre del cliente es requerido')
    .isLength({ max: 150 })
    .withMessage('Nombre debe tener máximo 150 caracteres'),
  body('clientEmail')
    .isEmail()
    .withMessage('Email válido es requerido')
    .normalizeEmail(),
  body('clientPhone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[0-9+\-\s()]+$/)
    .withMessage('Teléfono inválido'),
  body('startTime')
    .isISO8601()
    .withMessage('Fecha de inicio inválida (formato ISO 8601)'),
  body('endTime')
    .isISO8601()
    .withMessage('Fecha de fin inválida (formato ISO 8601)'),
  body('notes')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notas debe tener máximo 500 caracteres')
];

const getSlotsValidation = [
  query('specialistId')
    .isInt({ min: 1 })
    .withMessage('ID de especialista debe ser un número entero'),
  query('date')
    .isISO8601()
    .withMessage('Fecha inválida (formato YYYY-MM-DD)')
];

const updateStatusValidation = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID de cita debe ser un número entero'),
  body('status')
    .isIn(['pending', 'confirmed', 'completed', 'no_show', 'cancelled'])
    .withMessage('Estado inválido')
];

module.exports = {
  createAppointmentValidation,
  getSlotsValidation,
  updateStatusValidation
};