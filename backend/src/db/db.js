const { Pool, types } = require('pg');
const config = require('../config/database');

// Las citas usan TIMESTAMP sin zona: representan la hora local de la clínica.
// Evitamos que pg las convierta a Date, porque aplicaría la zona del servidor
// y al serializarlas a JSON la hora se desplazaría.
types.setTypeParser(1114, (value) => (value ? value.replace(' ', 'T') : value));

const pool = new Pool(
  process.env.NODE_ENV === 'production'
    ? config.production
    : config.development
);

module.exports = pool;