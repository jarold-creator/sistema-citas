const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointment.controller');
const {
  createAppointmentValidation,
  getSlotsValidation,
  updateStatusValidation
} = require('../middleware/validators');

router.post('/',
  createAppointmentValidation,
  appointmentController.create.bind(appointmentController)
);

router.get('/slots',
  getSlotsValidation,
  appointmentController.getAvailableSlots.bind(appointmentController)
);

router.get('/',
  appointmentController.getAll.bind(appointmentController)
);

router.patch('/:id/status',
  updateStatusValidation,
  appointmentController.updateStatus.bind(appointmentController)
);

router.get('/:id',
  appointmentController.getById.bind(appointmentController)
);

router.put('/:id',
  createAppointmentValidation,
  appointmentController.update.bind(appointmentController)
);

router.delete('/:id',
  appointmentController.delete.bind(appointmentController)
);

module.exports = router;