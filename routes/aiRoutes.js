const express = require('express');
const { analyzeMessage, analyzeImage, chat } = require('../controllers/aiController');

const router = express.Router();

/**
 * POST /api/ai/chat
 * Body: { message, userLocation, chatHistory?, preferences?, sessionId? }
 */
router.post('/chat', chat);

/**
 * POST /api/ai/analyze
 * Body: { message, chatHistory?, userLocation }
 */
router.post('/analyze', analyzeMessage);

/**
 * POST /api/ai/analyze-image
 * Body: { imageUrl, message, userLocation }
 */
router.post('/analyze-image', analyzeImage);

module.exports = router;
