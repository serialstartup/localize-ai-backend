const aiService = require('../services/aiService');
const searchService = require('../services/searchService');

const analyzeMessage = async (req, res, next) => {
  try {
    const { message, chatHistory, userLocation } = req.body;

    if (!message || !userLocation) {
      return res.status(400).json({ error: 'message and userLocation are required' });
    }

    const response = await aiService.analyzeMessage({ message, chatHistory, userLocation });
    res.json(response);
  } catch (error) {
    next(error);
  }
};

const analyzeImage = async (req, res, next) => {
  try {
    const { imageUrl, message, userLocation } = req.body;

    if (!imageUrl || !userLocation) {
      return res.status(400).json({ error: 'imageUrl and userLocation are required' });
    }

    const response = await aiService.analyzeImage({ imageUrl, message, userLocation });
    res.json({ result: response });
  } catch (error) {
    next(error);
  }
};

// Chat endpoint that handles the full AI conversation flow
const chat = async (req, res, next) => {
  try {
    const { message, userLocation, chatHistory = [], preferences, sessionId } = req.body;

    if (!message || !userLocation) {
      return res.status(400).json({ error: 'message and userLocation are required' });
    }

    // Use search service for full AI-powered search
    const searchResult = await searchService.searchPlaces(
      message,
      {
        location: userLocation,
        useAI: true,
        includeClosedPlaces: !preferences?.display?.showOpenOnly,
        maxResults: 20,
        radius: preferences?.display?.maxDistance ? preferences.display.maxDistance * 1000 : undefined,
        chatHistory
      }
    );

    // Format response for frontend
    const response = {
      success: true,
      sessionId: sessionId || null,
      response: searchResult.aiResponse?.response || 'İşte bulduğum yerler:',
      recommendations: searchResult.places?.map(place => ({
        name: place.name,
        image: place.image,
        description: place.aiReason || `${place.type} - ${place.rating}/5 puan`,
        distance: place.distance,
        tags: place.tags,
        rating: place.rating,
        isOpen: place.isOpen,
        aiHighlight: place.aiHighlight,
        googlePlaceId: place.googlePlaceId,
      })) || [],
      searchSuggestions: searchResult.aiResponse?.searchSuggestions || [],
      processingTime: searchResult.processingTime
    };

    res.json(response);
  } catch (error) {
    console.error('Chat endpoint error:', error);
    next(error);
  }
};

module.exports = {
  analyzeMessage,
  analyzeImage,
  chat
};
