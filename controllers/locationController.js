const locationService = require('../services/locationService');

exports.getLocation = async (req, res) => {
  try {
    // Frontend lokasyon gönderdi mi kontrol et
    const { latitude, longitude, city, country, address } = req.body || {};

    let location;

    if (latitude && longitude) {
      location = { latitude, longitude, city, country, address };
      locationService.setLastKnownLocation(location);
    } else {
      location = await locationService.getUserLocation();
    }

    res.json({
      success: true,
      location
    });
  } catch (error) {
    console.error('locationController.getLocation error:', error);
    res.status(500).json({
      success: false,
      message: 'Lokasyon alınamadı',
      error: error.message
    });
  }
};
