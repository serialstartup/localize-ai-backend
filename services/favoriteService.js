// Basit örnek: In-memory storage (gerçek projede DB kullan)
// UUID alternatifi - basit random ID generator
const generateId = () => {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
};

class FavoriteService {
  constructor() {
    this.favorites = new Map(); // userId -> [placeObjects]
  }

  addFavorite(userId, place) {
    if (!this.favorites.has(userId)) {
      this.favorites.set(userId, []);
    }

    const userFavorites = this.favorites.get(userId);
    // Eğer aynı mekan eklenmişse tekrar ekleme
    if (!userFavorites.find(p => p.id === place.id)) {
      userFavorites.push({ ...place, favoriteId: generateId() });
    }

    return userFavorites;
  }

  removeFavorite(userId, placeId) {
    if (!this.favorites.has(userId)) return [];
    const userFavorites = this.favorites.get(userId);
    const updated = userFavorites.filter(p => p.id !== placeId);
    this.favorites.set(userId, updated);
    return updated;
  }

  getFavorites(userId) {
    return this.favorites.get(userId) || [];
  }
}

module.exports = new FavoriteService();
