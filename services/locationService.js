const ENV_CONFIG = require('../config').ENV_CONFIG;

class LocationService {
  constructor() {
    this.lastKnownLocation = null;
  }

  async getUserLocation(fallback = true) {
    try {
      // Backend’de gerçek GPS yok, frontend’den gelmeli
      // Eğer frontend lokasyon sağlamadıysa fallback kullan
      if (this.lastKnownLocation) return this.lastKnownLocation;

      if (fallback) {
        const defaultLocation = {
          latitude: ENV_CONFIG.DEFAULT_LOCATION.latitude,
          longitude: ENV_CONFIG.DEFAULT_LOCATION.longitude,
          city: 'Istanbul',
          country: 'Turkey',
          address: 'Istanbul, Turkey'
        };
        this.lastKnownLocation = defaultLocation;
        return defaultLocation;
      }

      return null;
    } catch (error) {
      console.error('LocationService getUserLocation error:', error);
      return null;
    }
  }

  setLastKnownLocation(location) {
    this.lastKnownLocation = location;
  }
}

module.exports = new LocationService();
