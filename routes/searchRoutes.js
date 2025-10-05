const express = require('express');
const { 
  searchPlaces, 
  searchByCategory, 
  getSearchSuggestions,
  getPopularPlaces,
  getTrendingPlaces,
  getPersonalizedPlaces,
  getPlaceDetails,
  getPlacePhoto
} = require('../controllers/searchController');

const router = express.Router();

// Search routes
router.post('/', searchPlaces);                     // POST /api/search
router.post('/category', searchByCategory);         // POST /api/search/category  
router.post('/suggestions', getSearchSuggestions);  // POST /api/search/suggestions

// Specialized search routes
router.post('/popular', getPopularPlaces);          // POST /api/search/popular
router.post('/trending', getTrendingPlaces);        // POST /api/search/trending
router.post('/personalized', getPersonalizedPlaces); // POST /api/search/personalized

// Place details and photos
router.get('/place/:placeId', getPlaceDetails);     // GET /api/search/place/:placeId
router.get('/photo/:photoReference', getPlacePhoto); // GET /api/search/photo/:photoReference

module.exports = router;
