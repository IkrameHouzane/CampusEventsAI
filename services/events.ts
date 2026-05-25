import db from '../database/db';

// ── Type Event ────────────────────────────────────────────────
export type Event = {
  id: string;
  title: string;
  description: string;
  category: 'Talk' | 'Workshop' | 'Club' | 'Exam' | 'Other';
  start_date: string;
  end_date?: string;
  location: string;
  organizer?: string;
  capacity?: number;
  tags?: string;
  created_at?: string;
};

// ── Helper : exécuter une requête SELECT ──────────────────────
function queryAll(sql: string, args: any[] = []): Promise<Event[]> {
  return new Promise((resolve, reject) => {
    try {
      const result = db.getAllSync(sql, args);
      resolve(result as Event[]);
    } catch (e) {
      reject(e);
    }
  });
}

// ── Helper : exécuter INSERT / UPDATE / DELETE ────────────────
function execute(sql: string, args: any[] = []): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      db.runSync(sql, args);
      resolve();
    } catch (e) {
      reject(e);
    }
  });
}

// ── CRUD ──────────────────────────────────────────────────────

// Récupérer tous les événements triés par date
export function getAllEvents(): Promise<Event[]> {
  return queryAll('SELECT * FROM events ORDER BY start_date ASC');
}

// Récupérer un événement par son id
export function getEventById(id: string): Promise<Event[]> {
  return queryAll('SELECT * FROM events WHERE id = ?', [id]);
}

// Récupérer les événements à venir
export function getUpcomingEvents(): Promise<Event[]> {
  return queryAll(
    "SELECT * FROM events WHERE start_date >= datetime('now') ORDER BY start_date ASC"
  );
}

// Récupérer les événements passés
export function getPastEvents(): Promise<Event[]> {
  return queryAll(
    "SELECT * FROM events WHERE start_date < datetime('now') ORDER BY start_date DESC"
  );
}

// Recherche par titre (insensible à la casse)
export function searchEvents(query: string): Promise<Event[]> {
  return queryAll(
    'SELECT * FROM events WHERE LOWER(title) LIKE LOWER(?) ORDER BY start_date ASC',
    [`%${query}%`]
  );
}

// Filtrer par catégorie
export function getEventsByCategory(category: string): Promise<Event[]> {
  return queryAll(
    'SELECT * FROM events WHERE category = ? ORDER BY start_date ASC',
    [category]
  );
}

// Créer un événement
export function createEvent(event: Omit<Event, 'id' | 'created_at'>): Promise<void> {
  const id = Math.random().toString(36).substring(2) + Date.now().toString(36);
  return execute(
    `INSERT INTO events (id, title, description, category, start_date, end_date, location, organizer, capacity, tags)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      event.title,
      event.description,
      event.category,
      event.start_date,
      event.end_date ?? null,
      event.location,
      event.organizer ?? null,
      event.capacity ?? null,
      event.tags ?? null,
    ]
  );
}

// Modifier un événement
export function updateEvent(id: string, event: Omit<Event, 'id' | 'created_at'>): Promise<void> {
  return execute(
    `UPDATE events SET title=?, description=?, category=?, start_date=?, end_date=?,
     location=?, organizer=?, capacity=?, tags=? WHERE id=?`,
    [
      event.title,
      event.description,
      event.category,
      event.start_date,
      event.end_date ?? null,
      event.location,
      event.organizer ?? null,
      event.capacity ?? null,
      event.tags ?? null,
      id,
    ]
  );
}

// Supprimer un événement (CASCADE supprime inscriptions + favoris)
export function deleteEvent(id: string): Promise<void> {
  return execute('DELETE FROM events WHERE id = ?', [id]);
}

// Compter les inscrits à un événement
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