const express = require('express');
const router = express.Router();
const catalogController = require('../controllers/catalog.controller');

router.get('/specialists', catalogController.getSpecialists.bind(catalogController));
router.get('/services', catalogController.getServices.bind(catalogController));

module.exports = router;
