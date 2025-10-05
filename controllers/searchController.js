const searchService = require('../services/searchService');
const googlePlacesService = require('../services/googlePlacesService');

const searchPlaces = async (req, res, next) => {
  try {
    const { query, location, ...options } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const result = await searchService.searchPlaces(query, { location, ...options });
    res.json(result);
  } catch (error) {
    next(error);
  }
};

const searchByCategory = async (req, res, next) => {
  try {
    const { category, location, ...options } = req.body;
    
    if (!category) {
      return res.status(400).json({ error: 'Category is required' });
    }

    const places = await googlePlacesService.searchByCategory(category, location, options);
    res.json({
      success: true,
      places,
      totalResults: places.length
    });
  } catch (error) {
    next(error);
  }
};

const getSearchSuggestions = async (req, res, next) => {
  try {
    const { query, location, recentSearches } = req.body;
    
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    // Basic suggestions based on query
    const suggestions = [
      `${query} yakınımda`,
      `${query} restoran`,
      `${query} kafe`,
      `${query} market`,
      `${query} park`
    ].filter(s => s.length > 2);

    res.json({
      success: true,
      suggestions: suggestions.slice(0, 5)
    });
  } catch (error) {
    next(error);
  }
};

const getPopularPlaces = async (req, res, next) => {
  try {
    const { location, preferences, limit = 20 } = req.body;
    
    // Search for popular places in the area
    const places = await googlePlacesService.searchWithLocation(
      'popüler yerler restaurant kafe', 
      location, 
      { maxResults: limit }
    );

    // Sort by rating and popularity
    const popularPlaces = places
      .filter(place => place.rating && place.rating >= 4.0)
      .sort((a, b) => {
        const scoreA = (a.rating || 0) * (a.userRatingsTotal || 1);
        const scoreB = (b.rating || 0) * (b.userRatingsTotal || 1);
        return scoreB - scoreA;
      });

    res.json({
      success: true,
      data: popularPlaces,
      totalResults: popularPlaces.length,
      message: `${popularPlaces.length} popüler yer bulundu`
    });
  } catch (error) {
    next(error);
  }
};

const getTrendingPlaces = async (req, res, next) => {
  try {
    const { location, preferences, limit = 20 } = req.body;
    
    // Search for trending places
    const places = await googlePlacesService.searchWithLocation(
      'yeni açılan popüler mekanlar', 
      location, 
      { maxResults: limit }
    );

    // Filter for trending criteria
    const trendingPlaces = places
      .filter(place => place.rating >= 4.0 && (place.userRatingsTotal || 0) >= 10)
      .map(place => ({
        ...place,
        trending: true,
        trendingScore: (place.rating || 0) * Math.log((place.userRatingsTotal || 1) + 1)
      }));

    res.json({
      success: true,
      data: trendingPlaces,
      totalResults: trendingPlaces.length,
      message: `${trendingPlaces.length} trend yer bulundu`
    });
  } catch (error) {
    next(error);
  }
};

const getPersonalizedPlaces = async (req, res, next) => {
  try {
    const { location, preferences, limit = 20 } = req.body;
    
    if (!preferences || !preferences.interests || preferences.interests.length === 0) {
      // Fallback to popular places
      return getPopularPlaces(req, res, next);
    }

    // Create search query based on interests
    const interestMap = {
      'food_dining': 'restoran yemek',
      'art_culture': 'sanat müze kültür',
      'outdoors': 'doğa park spor',
      'nightlife': 'gece hayatı bar eğlence',
      'shopping': 'alışveriş market çarşı',
      'family': 'aile çocuk park',
      'local_experiences': 'yerel deneyim kültür',
      'historic_sites': 'tarihi yer müze'
    };

    const interestQueries = preferences.interests
      .map(interest => interestMap[interest] || interest)
      .join(' ');

    const places = await googlePlacesService.searchWithLocation(
      interestQueries, 
      location, 
      { maxResults: limit * 2 }
    );

    // Score places based on relevance to interests
    const personalizedPlaces = places.map(place => {
      let relevanceScore = place.rating || 0;
      
      const placeText = `${place.tags?.join(' ') || ''} ${place.name?.toLowerCase() || ''}`.toLowerCase();
      
      preferences.interests.forEach(interest => {
        const keywords = (interestMap[interest] || interest).split(' ');
        keywords.forEach(keyword => {
          if (placeText.includes(keyword.toLowerCase())) {
            relevanceScore += 0.5;
          }
        });
      });

      return {
        ...place,
        relevanceScore,
        personalizedFor: preferences.interests
      };
    });

    // Sort by relevance and limit results
    const sortedPlaces = personalizedPlaces
      .sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0))
      .slice(0, limit);

    res.json({
      success: true,
      data: sortedPlaces,
      totalResults: sortedPlaces.length,
      message: `${sortedPlaces.length} kişiselleştirilmiş öneri bulundu`,
      basedOnInterests: preferences.interests
    });
  } catch (error) {
    next(error);
  }
};

const getPlaceDetails = async (req, res, next) => {
  try {
    const { placeId } = req.params;
    
    if (!placeId) {
      return res.status(400).json({ error: 'Place ID is required' });
    }

    const details = await googlePlacesService.getPlaceDetails(placeId);
    
    if (!details) {
      return res.status(404).json({ error: 'Place not found' });
    }

    res.json({
      success: true,
      data: details
    });
  } catch (error) {
    next(error);
  }
};

const getPlacePhoto = async (req, res, next) => {
  try {
    const { photoReference } = req.params;
    const { maxwidth = 800, maxheight = 600 } = req.query;
    
    if (!photoReference) {
      return res.status(400).json({ error: 'Photo reference is required' });
    }

    const photoUrl = googlePlacesService.getPhotoUrl(photoReference, {
      maxwidth: parseInt(maxwidth),
      maxheight: parseInt(maxheight)
    });

    // Redirect to the photo URL instead of returning JSON
    res.redirect(photoUrl);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  searchPlaces,
  searchByCategory,
  getSearchSuggestions,
  getPopularPlaces,
  getTrendingPlaces,
  getPersonalizedPlaces,
  getPlaceDetails,
  getPlacePhoto
};
