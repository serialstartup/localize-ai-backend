const googlePlacesService = require('./googlePlacesService');
const locationService = require('./locationService');
const openaiService = require('./openaiService');

class SearchService {
  constructor() {
    this.searchCache = new Map();
    this.CACHE_DURATION = 5 * 60 * 1000; // 5 dakika
  }

  async searchPlaces(query, options = {}) {
    try {
      const startTime = Date.now();

      // Kullanıcı lokasyonu al
      const userLocation = options.location || await locationService.getUserLocation();

      // Cache key oluştur
      const cacheKey = this.getCacheKey(query, userLocation, options);
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;

      // Google Places API ile ara
      let places = await googlePlacesService.searchWithLocation(
        query,
        userLocation,
        { radius: options.radius, type: options.placeType, maxResults: options.maxResults }
      );

      // AI öneri ekle (opsiyonel)
      let aiResponse;
      if (options.useAI && places.length > 0) {
        aiResponse = await openaiService.generateRecommendations({
          message: query,
          places,
          userLocation,
          chatHistory: options.chatHistory || []
        });
      }

      const result = {
        places,
        aiResponse,
        searchQuery: query,
        location: userLocation,
        totalResults: places.length,
        processingTime: Date.now() - startTime
      };

      this.setCache(cacheKey, result);

      return result;
    } catch (error) {
      console.error('SearchService.searchPlaces error:', error);
      return {
        places: [],
        searchQuery: query,
        location: options.location || await locationService.getUserLocation(),
        totalResults: 0,
        processingTime: 0
      };
    }
  }

  // Cache key
  getCacheKey(query, location, options) {
    return [
      query.toLowerCase().trim(),
      `${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`,
      options.radius || 1000,
      options.placeType || 'all',
      options.maxResults || 20
    ].join('|');
  }

  getFromCache(key) {
    const cached = this.searchCache.get(key);
    if (!cached) return null;
    if (Date.now() - cached.timestamp > this.CACHE_DURATION) {
      this.searchCache.delete(key);
      return null;
    }
    return cached.result;
  }

  setCache(key, result) {
    if (this.searchCache.size >= 50) {
      const oldestKey = this.searchCache.keys().next().value;
      this.searchCache.delete(oldestKey);
    }
    this.searchCache.set(key, { result, timestamp: Date.now() });
  }
}

module.exports = new SearchService();
