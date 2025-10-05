const express = require('express');
const { addFavorite, removeFavorite, getFavorites } = require('../controllers/favoriteController');

const router = express.Router();

router.post('/', addFavorite);
router.get('/', getFavorites);
router.delete('/:placeId', removeFavorite);

module.exports = router;
