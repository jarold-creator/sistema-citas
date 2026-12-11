const appointmentModel = require('../models/appointment.model');
const { validationResult } = require('express-validator');

class AppointmentController {
  async create(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { specialistId, serviceId, clientName, clientEmail, clientPhone, startTime, endTime, notes } = req.body;

      const startDate = new Date(startTime);
      const endDate = new Date(endTime);

      if (startDate >= endDate) {
        return res.status(400).json({
          error: 'La fecha de inicio debe ser anterior a la fecha de fin'
        });
      }

      const isOverlapping = await appointmentModel.findOverlapping(specialistId, startTime, endTime);
      if (isOverlapping) {
        return res.status(409).json({
          error: 'Ya existe una cita para este especialista en el horario seleccionado'
        });
      }

      const isBlocked = await appointmentModel.findBlockedSlot(specialistId, startTime, endTime);
      if (isBlocked) {
        return res.status(409).json({
          error: 'El horario seleccionado está bloqueado (mantenimiento o vacaciones)'
        });
      }

      const newAppointment = await appointmentModel.create({
        specialistId,
        serviceId,
        clientName,
        clientEmail,
        clientPhone,
        startTime,
        endTime,
        notes
      });

      return res.status(201).json({
        message: 'Cita creada exitosamente',
        appointment: newAppointment
      });
    } catch (error) {
      console.error('Error al crear cita:', error);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  async getAvailableSlots(req, res) {
    try {
      const { specialistId, date } = req.query;

      if (!specialistId || !date) {
        return res.status(400).json({ error: 'specialistId y date son requeridos' });
      }

      const appointments = await appointmentModel.getByDate(parseInt(specialistId), date);
      const blockedSlots = await appointmentModel.getBlockedSlots(parseInt(specialistId), date);

      const slots = [];
      const startHour = 9;
      const endHour = 18;

      for (let hour = startHour; hour < endHour; hour++) {
        const slotStart = new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`);
        const slotEnd = new Date(`${date}T${String(hour + 1).padStart(2, '0')}:00:00`);

        const isOccupied = appointments.some(appt => {
          const apptStart = new Date(appt.start_time);
          const apptEnd = new Date(appt.end_time);
          return (apptStart < slotEnd && apptEnd > slotStart);
        });

        const isBlocked = blockedSlots.some(block => {
          const blockStart = new Date(block.start_time);
          const blockEnd = new Date(block.end_time);
          return (blockStart < slotEnd && blockEnd > slotStart);
        });

        slots.push({
          time: `${String(hour).padStart(2, '0')}:00`,
          available: !isOccupied && !isBlocked,
          occupied: isOccupied,
          blocked: isBlocked
        });
      }

      return res.json({ date, specialistId: parseInt(specialistId), slots });
    } catch (error) {
      console.error('Error al obtener slots:', error);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  async getAll(req, res) {
    try {
      const appointments = await appointmentModel.getAll();
      return res.json(appointments);
    } catch (error) {
      console.error('Error al obtener citas:', error);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  async updateStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const validStatuses = ['pending', 'confirmed', 'completed', 'no_show', 'cancelled'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          error: `Estado inválido. Estados válidos: ${validStatuses.join(', ')}`
        });
      }

      const appointment = await appointmentModel.updateStatus(id, status);
      if (!appointment) {
        return res.status(404).json({ error: 'Cita no encontrada' });
      }

      return res.json({ message: 'Estado actualizado', appointment });
    } catch (error) {
      console.error('Error al actualizar estado:', error);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  async update(req, res) {
    try {
      const { id } = req.params;
      const { specialistId, serviceId, clientName, clientEmail, clientPhone, startTime, endTime, notes } = req.body;

      const startDate = new Date(startTime);
      const endDate = new Date(endTime);

      if (startDate >= endDate) {
        return res.status(400).json({ error: 'La fecha de inicio debe ser anterior a la fecha de fin' });
      }

      const isOverlapping = await appointmentModel.findOverlapping(specialistId, startTime, endTime, parseInt(id));
      if (isOverlapping) {
        return res.status(409).json({ error: 'Ya existe una cita para este especialista en el horario seleccionado' });
      }

      const appointment = await appointmentModel.update(id, { specialistId, serviceId, clientName, clientEmail, clientPhone, startTime, endTime, notes });
      if (!appointment) {
        return res.status(404).json({ error: 'Cita no encontrada' });
      }

      return res.json({ message: 'Cita actualizada', appointment });
    } catch (error) {
      console.error('Error al actualizar cita:', error);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;
      const appointment = await appointmentModel.delete(id);
      if (!appointment) {
        return res.status(404).json({ error: 'Cita no encontrada' });
      }
      return res.json({ message: 'Cita eliminada' });
    } catch (error) {
      console.error('Error al eliminar cita:', error);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  async getById(req, res) {
    try {
      const { id } = req.params;
      const appointment = await appointmentModel.getById(id);
      if (!appointment) {
        return res.status(404).json({ error: 'Cita no encontrada' });
      }
      return res.json(appointment);
    } catch (error) {
      console.error('Error al obtener cita:', error);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
  }
}

module.exports = new AppointmentController();