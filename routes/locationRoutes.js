const express = require('express');
const router = express.Router();
const locationController = require('../controllers/locationController');

// POST /api/location
// Frontend kullanıcı lokasyonunu gönderirse kaydeder, yoksa default döner
router.post('/', locationController.getLocation);

module.exports = router;
