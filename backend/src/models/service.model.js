const pool = require('../db/db');

class ServiceModel {
  async getAll() {
    const query = `
      SELECT id, name, duration_minutes, price
      FROM services
      ORDER BY name
    `;
    const result = await pool.query(query);
    return result.rows;
  }
}

module.exports = new ServiceModel();
