import db from '../database/db';

// Récupérer tous les favoris d'un utilisateur
export function getFavorites(userId: string): Promise<string[]> {
  return new Promise((resolve, reject) => {
    try {
      const result = db.getAllSync(
        'SELECT event_id FROM favorites WHERE user_id = ?',
        [userId]
      ) as { event_id: string }[];
      resolve(result.map(r => r.event_id));
    } catch (e) {
      reject(e);
    }
  });
}

// Vérifier si un événement est en favori
export function isFavorite(userId: string, eventId: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    try {
      const result = db.getFirstSync(
        'SELECT id FROM favorites WHERE user_id = ? AND event_id = ?',
        [userId, eventId]
      );
      resolve(!!result);
    } catch (e) {
      reject(e);
    }
  });
}

// Ajouter un favori
export function addFavorite(userId: string, eventId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const id = Math.random().toString(36).substring(2) + Date.now().toString(36);
      db.runSync(
        'INSERT OR IGNORE INTO favorites (id, user_id, event_id) VALUES (?, ?, ?)',
        [id, userId, eventId]
      );
      resolve();
    } catch (e) {
      reject(e);
    }
  });
}

// Retirer un favori
export function removeFavorite(userId: string, eventId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      db.runSync(
        'DELETE FROM favorites WHERE user_id = ? AND event_id = ?',
        [userId, eventId]
      );
      resolve();
    } catch (e) {
      reject(e);
    }
  });
}

// Toggle favori (ajouter si absent, retirer si présent)
export async function toggleFavorite(userId: string, eventId: string): Promise<boolean> {
  const fav = await isFavorite(userId, eventId);
  if (fav) {
    await removeFavorite(userId, eventId);
    return false; // retiré
  } else {
    await addFavorite(userId, eventId);
    return true; // ajouté
  }
}