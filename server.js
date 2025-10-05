const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { authenticateToken, optionalAuth } = require('./middleware/authMiddleware');
const errorHandler = require('./middleware/errorMiddleware');
const limiter = require('./middleware/rateLimiter');
require('dotenv').config();

// Route importları
const searchRoutes = require('./routes/searchRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const aiRoutes = require('./routes/aiRoutes');
const locationRoutes = require('./routes/locationRoutes'); // Eğer location eklediysek

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet());

// CORS configuration
const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Global rate limiting
app.use(limiter);

// Routes with smart authentication
app.use('/api/search', optionalAuth, searchRoutes);        // Optional auth for better personalization
app.use('/api/favorites', authenticateToken, favoriteRoutes); // Auth required for favorites
app.use('/api/ai', optionalAuth, aiRoutes);               // Optional auth for personalized AI
app.use('/api/location', locationRoutes);                 // No auth required for location

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'HelpMe Backend API'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    availableEndpoints: [
      'GET /health',
      // Search endpoints
      'POST /api/search',
      'POST /api/search/category',
      'POST /api/search/suggestions', 
      'POST /api/search/popular',
      'POST /api/search/trending',
      'POST /api/search/personalized',
      // AI endpoints
      'POST /api/ai/chat',
      'POST /api/ai/analyze',
      'POST /api/ai/analyze-image',
      // Favorites endpoints (auth required)
      'POST /api/favorites/add',
      'POST /api/favorites/remove',
      'GET /api/favorites/:userId',
      // Location endpoints
      'GET /api/location'
    ]
  });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// Global error handler
app.use((error, _req, res, _next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 HelpMe Backend API running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
});

module.exports = app;