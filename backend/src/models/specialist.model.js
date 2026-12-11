const pool = require('../db/db');

class SpecialistModel {
  async getAll() {
    const query = `
      SELECT id, name, email, specialty
      FROM specialists
      ORDER BY name
    `;
    const result = await pool.query(query);
    return result.rows;
  }
}

module.exports = new SpecialistModel();
