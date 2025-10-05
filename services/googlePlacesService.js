const axios = require('axios');
require('dotenv').config();

class GooglePlacesService {
  constructor() {
    this.apiKey = process.env.GOOGLE_MAPS_API_KEY;
    this.baseUrl = 'https://maps.googleapis.com/maps/api/place';
    
    if (!this.apiKey) {
      console.warn('Google Maps API key not found. Some features may not work.');
    }
  }

  /**
   * Search for places with location
   */
  async searchWithLocation(query, userLocation, options = {}) {
    try {
      if (!this.apiKey) {
        console.warn('Google Places API key not available, returning empty results');
        return [];
      }

      const {
        radius = 5000,
        type = '',
        maxResults = 20
      } = options;

      // Use Text Search API for general queries
      const searchUrl = `${this.baseUrl}/textsearch/json`;
      const params = {
        query: `${query} near ${userLocation.latitude},${userLocation.longitude}`,
        location: `${userLocation.latitude},${userLocation.longitude}`,
        radius: radius,
        key: this.apiKey,
        language: 'tr'
      };

      if (type) {
        params.type = type;
      }

      const response = await axios.get(searchUrl, { params });
      
      if (response.data.status !== 'OK' && response.data.status !== 'ZERO_RESULTS') {
        console.error('Google Places API error:', response.data.status, response.data.error_message);
        return [];
      }

      const places = response.data.results || [];
      
      // Transform Google Places data to our format
      const transformedPlaces = places.slice(0, maxResults).map((place, index) => 
        this.transformPlaceData(place, userLocation, index)
      );

      return transformedPlaces;
    } catch (error) {
      console.error('GooglePlacesService.searchWithLocation error:', error);
      return [];
    }
  }

  /**
   * Search places by category/type
   */
  async searchByCategory(category, userLocation, options = {}) {
    try {
      if (!this.apiKey) {
        console.warn('Google Places API key not available, returning empty results');
        return [];
      }

      const {
        radius = 5000,
        maxResults = 20
      } = options;

      // Map category to Google Places types
      const typeMapping = {
        'restaurant': 'restaurant',
        'food': 'restaurant',
        'cafe': 'cafe',
        'shopping': 'shopping_mall',
        'gas_station': 'gas_station',
        'hospital': 'hospital',
        'pharmacy': 'pharmacy',
        'bank': 'bank',
        'atm': 'atm',
        'tourist_attraction': 'tourist_attraction',
        'park': 'park'
      };

      const googleType = typeMapping[category.toLowerCase()] || category;

      // Use Nearby Search API for category searches
      const searchUrl = `${this.baseUrl}/nearbysearch/json`;
      const params = {
        location: `${userLocation.latitude},${userLocation.longitude}`,
        radius: radius,
        type: googleType,
        key: this.apiKey,
        language: 'tr'
      };

      const response = await axios.get(searchUrl, { params });
      
      if (response.data.status !== 'OK' && response.data.status !== 'ZERO_RESULTS') {
        console.error('Google Places API error:', response.data.status, response.data.error_message);
        return [];
      }

      const places = response.data.results || [];
      
      // Transform Google Places data to our format
      const transformedPlaces = places.slice(0, maxResults).map((place, index) => 
        this.transformPlaceData(place, userLocation, index)
      );

      return transformedPlaces;
    } catch (error) {
      console.error('GooglePlacesService.searchByCategory error:', error);
      return [];
    }
  }

  /**
   * Get place details by place ID
   */
  async getPlaceDetails(placeId) {
    try {
      if (!this.apiKey) {
        console.warn('Google Places API key not available');
        return null;
      }

      const detailsUrl = `${this.baseUrl}/details/json`;
      const params = {
        place_id: placeId,
        fields: 'name,formatted_address,geometry,rating,user_ratings_total,price_level,formatted_phone_number,website,opening_hours,photos,types,reviews',
        key: this.apiKey,
        language: 'tr'
      };

      const response = await axios.get(detailsUrl, { params });
      
      if (response.data.status !== 'OK') {
        console.error('Google Places Details API error:', response.data.status);
        return null;
      }

      return response.data.result;
    } catch (error) {
      console.error('GooglePlacesService.getPlaceDetails error:', error);
      return null;
    }
  }

  /**
   * Transform Google Places API data to our internal format
   */
  transformPlaceData(googlePlace, userLocation, index = 0) {
    const location = googlePlace.geometry?.location;
    const distance = location ? this.calculateDistance(
      userLocation.latitude,
      userLocation.longitude,
      location.lat,
      location.lng
    ) : null;

    return {
      id: googlePlace.place_id,
      googlePlaceId: googlePlace.place_id,
      name: googlePlace.name,
      type: this.getMainType(googlePlace.types),
      address: googlePlace.formatted_address || googlePlace.vicinity,
      location: location ? {
        latitude: location.lat,
        longitude: location.lng
      } : null,
      rating: googlePlace.rating || null,
      userRatingsTotal: googlePlace.user_ratings_total || 0,
      priceLevel: googlePlace.price_level || null,
      distance: distance ? `${distance.toFixed(1)} km` : null,
      distanceValue: distance || 0,
      isOpen: this.getOpenStatus(googlePlace.opening_hours),
      phone: googlePlace.formatted_phone_number || null,
      website: googlePlace.website || null,
      photos: this.getPhotoUrls(googlePlace.photos),
      tags: this.generateTags(googlePlace),
      openingHours: this.formatOpeningHours(googlePlace.opening_hours),
      image: this.getFirstPhotoUrl(googlePlace.photos),
      confidenceScore: Math.max(0.5, (googlePlace.rating || 3) / 5),
      rankOrder: index + 1
    };
  }

  /**
   * Get the main type from Google Places types array
   */
  getMainType(types) {
    if (!types || !Array.isArray(types)) return 'Yer';

    // Priority order for main types
    const typeMapping = {
      'restaurant': 'Restoran',
      'food': 'Yemek',
      'cafe': 'Kafe',
      'shopping_mall': 'Alışveriş Merkezi',
      'store': 'Mağaza',
      'gas_station': 'Benzin İstasyonu',
      'hospital': 'Hastane',
      'pharmacy': 'Eczane',
      'bank': 'Banka',
      'atm': 'ATM',
      'tourist_attraction': 'Turistik Yer',
      'park': 'Park',
      'lodging': 'Konaklama',
      'gym': 'Spor Salonu',
      'beauty_salon': 'Güzellik Salonu',
      'hair_care': 'Kuaför'
    };

    for (const type of types) {
      if (typeMapping[type]) {
        return typeMapping[type];
      }
    }

    return types[0] ? this.capitalizeFirst(types[0].replace(/_/g, ' ')) : 'Yer';
  }

  /**
   * Get open status from opening_hours
   */
  getOpenStatus(openingHours) {
    if (!openingHours) return undefined;
    return openingHours.open_now;
  }

  /**
   * Format opening hours for display
   */
  formatOpeningHours(openingHours) {
    if (!openingHours || !openingHours.weekday_text) return null;
    return openingHours.weekday_text;
  }

  /**
   * Get photo URLs from Google Places photos
   */
  getPhotoUrls(photos, maxPhotos = 3) {
    if (!photos || !Array.isArray(photos)) return [];

    return photos.slice(0, maxPhotos).map(photo => 
      `${this.baseUrl}/photo?maxwidth=400&photo_reference=${photo.photo_reference}&key=${this.apiKey}`
    );
  }

  /**
   * Get first photo URL for main image
   */
  getFirstPhotoUrl(photos) {
    const photoUrls = this.getPhotoUrls(photos, 1);
    return photoUrls.length > 0 ? photoUrls[0] : null;
  }

  /**
   * Generate tags based on place data
   */
  generateTags(googlePlace) {
    const tags = [];
    
    // Add rating-based tags
    if (googlePlace.rating) {
      if (googlePlace.rating >= 4.5) tags.push('Yüksek Puanlı');
      else if (googlePlace.rating >= 4.0) tags.push('Popüler');
    }

    // Add price level tags
    if (googlePlace.price_level !== undefined) {
      const priceLabels = ['Ücretsiz', 'Uygun Fiyatlı', 'Orta Fiyat', 'Pahalı', 'Çok Pahalı'];
      if (priceLabels[googlePlace.price_level]) {
        tags.push(priceLabels[googlePlace.price_level]);
      }
    }

    // Add type-based tags
    if (googlePlace.types && Array.isArray(googlePlace.types)) {
      const typeTagMapping = {
        'meal_takeaway': 'Paket Servis',
        'meal_delivery': 'Teslimat',
        'outdoor_seating': 'Açık Hava',
        'wheelchair_accessible': 'Engelli Erişimi',
        'wifi': 'WiFi',
        'parking': 'Otopark'
      };

      googlePlace.types.forEach(type => {
        if (typeTagMapping[type]) {
          tags.push(typeTagMapping[type]);
        }
      });
    }

    return tags.slice(0, 4); // Limit to 4 tags
  }

  /**
   * Calculate distance between two coordinates
   */
  calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  /**
   * Capitalize first letter
   */
  capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }
}

module.exports = new GooglePlacesService();