require('dotenv').config();

const ENV_CONFIG = {
  // OpenAI Configuration
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,
  
  // Google Configuration
  GOOGLE_MAPS_API_KEY: process.env.GOOGLE_MAPS_API_KEY,
  
  // JWT Configuration
  JWT_SECRET: process.env.JWT_SECRET,
  
  // Server Configuration
  PORT: process.env.PORT || 3001,
  NODE_ENV: process.env.NODE_ENV || 'development',
  
  // CORS Configuration
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'],
  
  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
  RATE_LIMIT_MAX_REQUESTS: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  
  // Default Location (Istanbul)
  DEFAULT_LOCATION: {
    latitude: 41.0082,
    longitude: 28.9784,
  },
  DEFAULT_SEARCH_RADIUS: 5000,
  
  // App Environment
  IS_DEV: process.env.NODE_ENV !== 'production',
  IS_PROD: process.env.NODE_ENV === 'production',
};

// Validation
const validateConfig = () => {
  const requiredKeys = [
    'OPENAI_API_KEY',
    'GOOGLE_MAPS_API_KEY',
    'JWT_SECRET'
  ];

  const missingKeys = requiredKeys.filter(key => !ENV_CONFIG[key]);
  
  if (missingKeys.length > 0) {
    console.warn(`⚠️  Missing environment variables: ${missingKeys.join(', ')}`);
    console.warn('Please check your .env file');
  }
};

// Run validation
validateConfig();

module.exports = {
  ENV_CONFIG,
  default: ENV_CONFIG
};