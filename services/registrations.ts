import db from '../database/db';
import { Event } from './events';


// Vérifier si un étudiant est inscrit à un événement
export function isRegistered(userId: string, eventId: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    try {
      const result = db.getFirstSync(
        'SELECT id FROM registrations WHERE user_id = ? AND event_id = ?',
        [userId, eventId]
      );
      resolve(!!result);
    } catch (e) {
      reject(e);
    }
  });
}

// Récupérer toutes les inscriptions d'un utilisateur (avec détails événement)
export function getUserRegistrations(userId: string): Promise<Event[]> {
  return new Promise((resolve, reject) => {
    try {
      const result = db.getAllSync(
        `SELECT e.* FROM events e
         INNER JOIN registrations r ON e.id = r.event_id
         WHERE r.user_id = ?
         ORDER BY e.start_date ASC`,
        [userId]
      ) as Event[];
      resolve(result);
    } catch (e) {
      reject(e);
    }
  });
}

// Récupérer les IDs des événements où l'utilisateur est inscrit
export function getUserRegistrationIds(userId: string): Promise<string[]> {
  return new Promise((resolve, reject) => {
    try {
      const result = db.getAllSync(
        'SELECT event_id FROM registrations WHERE user_id = ?',
        [userId]
      ) as { event_id: string }[];
      resolve(result.map(r => r.event_id));
    } catch (e) {
      reject(e);
    }
  });
}

// S'inscrire à un événement
export function registerToEvent(userId: string, eventId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const id = Math.random().toString(36).substring(2) + Date.now().toString(36);
      db.runSync(
        'INSERT OR IGNORE INTO registrations (id, user_id, event_id) VALUES (?, ?, ?)',
        [id, userId, eventId]
      );
      resolve();
    } catch (e) {
      reject(e);
    }
  });
}

// Annuler une inscription
export function cancelRegistration(userId: string, eventId: string): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      db.runSync(
        'DELETE FROM registrations WHERE user_id = ? AND event_id = ?',
        [userId, eventId]
      );
      resolve();
    } catch (e) {
      reject(e);
    }
  });
}

// Compter le nombre d'inscrits à un événement
export function getRegistrationCount(eventId: string): Promise<number> {
  return new Promise((resolve, reject) => {
    try {
      const result = db.getFirstSync(
        'SELECT COUNT(*) as count FROM registrations WHERE event_id = ?',
        [eventId]
      ) as { count: number } | null;
      resolve(result?.count ?? 0);
    } catch (e) {
      reject(e);
    }
  });
}

// Vérifier si l'événement est complet
export async function isEventFull(eventId: string, capacity: number | undefined): Promise<boolean> {
  if (!capacity) return false; // pas de limite
  const count = await getRegistrationCount(eventId);
  return count >= capacity;
}