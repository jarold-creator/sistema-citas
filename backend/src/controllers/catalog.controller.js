const specialistModel = require('../models/specialist.model');
const serviceModel = require('../models/service.model');

class CatalogController {
  async getSpecialists(req, res) {
    try {
      const specialists = await specialistModel.getAll();
      return res.json(specialists);
    } catch (error) {
      console.error('Error al obtener especialistas:', error);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
  }

  async getServices(req, res) {
    try {
      const services = await serviceModel.getAll();
      return res.json(services);
    } catch (error) {
      console.error('Error al obtener servicios:', error);
      return res.status(500).json({ error: 'Error interno del servidor' });
    }
  }
}

module.exports = new CatalogController();
