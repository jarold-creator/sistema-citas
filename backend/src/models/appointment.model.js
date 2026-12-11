const pool = require('../db/db');

class AppointmentModel {
  async findOverlapping(specialistId, startTime, endTime, excludeId = null) {
    const query = excludeId
      ? `SELECT check_appointment_overlap($1, $2, $3, $4) as overlap`
      : `SELECT check_appointment_overlap($1, $2, $3, NULL) as overlap`;

    const params = excludeId
      ? [specialistId, startTime, endTime, excludeId]
      : [specialistId, startTime, endTime];

    const result = await pool.query(query, params);
    return result.rows[0].overlap;
  }

  async findBlockedSlot(specialistId, startTime, endTime) {
    const query = `SELECT check_blocked_slot($1, $2, $3) as blocked`;
    const result = await pool.query(query, [specialistId, startTime, endTime]);
    return result.rows[0].blocked;
  }

  async create(appointmentData) {
    const { specialistId, serviceId, clientName, clientEmail, clientPhone, startTime, endTime, notes } = appointmentData;

    const query = `
      INSERT INTO appointments (specialist_id, service_id, client_name, client_email, client_phone, start_time, end_time, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;

    const values = [specialistId, serviceId, clientName, clientEmail, clientPhone, startTime, endTime, notes];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  async getByDate(specialistId, date) {
    const query = `
      SELECT * FROM appointments
      WHERE specialist_id = $1
        AND DATE(start_time) = $2
        AND status NOT IN ('cancelled', 'no_show')
      ORDER BY start_time
    `;
    const result = await pool.query(query, [specialistId, date]);
    return result.rows;
  }

  async getBlockedSlots(specialistId, date) {
    const query = `
      SELECT * FROM blocked_slots
      WHERE specialist_id = $1
        AND DATE(start_time) = $2
      ORDER BY start_time
    `;
    const result = await pool.query(query, [specialistId, date]);
    return result.rows;
  }

  async updateStatus(id, status) {
    const query = `
      UPDATE appointments SET status = $1 WHERE id = $2 RETURNING *
    `;
    const result = await pool.query(query, [status, id]);
    return result.rows[0];
  }

  async getAll() {
    const query = `
      SELECT a.*, s.name as specialist_name, sv.name as service_name
      FROM appointments a
      JOIN specialists s ON a.specialist_id = s.id
      JOIN services sv ON a.service_id = sv.id
      ORDER BY a.start_time DESC
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  async getById(id) {
    const query = `
      SELECT a.*, s.name as specialist_name, sv.name as service_name
      FROM appointments a
      JOIN specialists s ON a.specialist_id = s.id
      JOIN services sv ON a.service_id = sv.id
      WHERE a.id = $1
    `;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }

  async update(id, data) {
    const { specialistId, serviceId, clientName, clientEmail, clientPhone, startTime, endTime, notes } = data;
    const query = `
      UPDATE appointments 
      SET specialist_id = $1, service_id = $2, client_name = $3, client_email = $4,
          client_phone = $5, start_time = $6, end_time = $7, notes = $8
      WHERE id = $9
      RETURNING *
    `;
    const result = await pool.query(query, [specialistId, serviceId, clientName, clientEmail, clientPhone, startTime, endTime, notes, id]);
    return result.rows[0];
  }

  async delete(id) {
    const query = `DELETE FROM appointments WHERE id = $1 RETURNING *`;
    const result = await pool.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = new AppointmentModel();