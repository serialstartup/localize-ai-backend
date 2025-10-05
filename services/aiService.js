const openaiService = require("./openaiService");

class AIService {
  /**
   * Analyze user message and get AI recommendations
   */
  async analyzeMessage(request) {
    const { message, userLocation, chatHistory = [] } = request;

    return openaiService.generateRecommendations({
      message,
      userLocation,
      chatHistory,
      places: [], // Empty if we only want textual recommendations
    });
  }

  
  /**
   * Analyze image for place recommendations
   */
  async analyzeImage(request) {
    const { imageUrl, message, userLocation } = request;

    if (!imageUrl) {
      throw new Error("Image URL is required");
    }

    return openaiService.analyzeImageForPlaces(imageUrl, message, userLocation);
  }
}

module.exports = new AIService();
