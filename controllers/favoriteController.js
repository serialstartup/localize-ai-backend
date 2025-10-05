const favoriteService = require('../services/favoriteService');

exports.addFavorite = (req, res) => {
  try {
    const { userId, place } = req.body;
    if (!userId || !place) {
      return res.status(400).json({ success: false, message: 'userId ve place gerekli' });
    }

    const favorites = favoriteService.addFavorite(userId, place);
    res.json({ success: true, favorites });
  } catch (error) {
    console.error('favoriteController.addFavorite error:', error);
    res.status(500).json({ success: false, message: 'Favori eklenirken hata oluştu' });
  }
};

exports.removeFavorite = (req, res) => {
  try {
    const { userId, placeId } = req.body;
    if (!userId || !placeId) {
      return res.status(400).json({ success: false, message: 'userId ve placeId gerekli' });
    }

    const favorites = favoriteService.removeFavorite(userId, placeId);
    res.json({ success: true, favorites });
  } catch (error) {
    console.error('favoriteController.removeFavorite error:', error);
    res.status(500).json({ success: false, message: 'Favori silinirken hata oluştu' });
  }
};

exports.getFavorites = (req, res) => {
  try {
    const { userId } = req.params;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'userId gerekli' });
    }

    const favorites = favoriteService.getFavorites(userId);
    res.json({ success: true, favorites });
  } catch (error) {
    console.error('favoriteController.getFavorites error:', error);
    res.status(500).json({ success: false, message: 'Favoriler alınırken hata oluştu' });
  }
};
