import db from '../database/db';
import { getAllEvents, getUpcomingEvents } from './events';
import { getUserRegistrations } from './registrations';
import { getFavorites } from './favorites';
import { getProfile } from './profile';

// ── Appel API Groq ────────────────────────────────────────────
async function callClaude(system: string, userMessage: string): Promise<string> {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.EXPO_PUBLIC_LLM_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 1000,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: userMessage },
      ],
    }),
  });

  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || 'Erreur API Groq');
  return data.choices[0].message.content;
}

// ── Cache ─────────────────────────────────────────────────────
function getCached(cacheKey: string): string | null {
  try {
    const row = db.getFirstSync(
      'SELECT result FROM llm_results WHERE cache_key = ?',
      [cacheKey]
    ) as { result: string } | null;
    return row?.result ?? null;
  } catch { return null; }
}

function saveCache(cacheKey: string, result: string) {
  try {
    const id = Math.random().toString(36).substring(2) + Date.now().toString(36);
    db.runSync(
      'INSERT OR REPLACE INTO llm_results (id, cache_key, result) VALUES (?, ?, ?)',
      [id, cacheKey, result]
    );
  } catch {}
}

// ── PROMPT 1 : Recherche en langage naturel ───────────────────
export async function naturalLanguageSearch(query: string): Promise<{id: string, title: string, reason: string}[]> {
  const cacheKey = `search:${query}`;
  const cached = getCached(cacheKey);
  if (cached) return JSON.parse(cached);

  const events = await getAllEvents();
  const catalog = JSON.stringify(events.map(e => ({
    id: e.id, title: e.title, description: e.description,
    category: e.category, tags: e.tags, start_date: e.start_date
  }))).substring(0, 6000);

  const system = `Tu es un assistant universitaire. Tu reçois un catalogue d'événements en JSON et une requête en langage naturel.
Identifie les événements pertinents même si les mots-clés ne correspondent pas exactement (recherche sémantique).
Réponds UNIQUEMENT avec du JSON valide sans markdown : {"results":[{"id":"...","title":"...","reason":"Justification courte en français"}]}
Maximum 5 résultats. Si aucun résultat pertinent : {"results":[]}`;

  const result = await callClaude(system, `Requête: "${query}"\n\nCatalogue:\n${catalog}`);
  const parsed = JSON.parse(result);
  saveCache(cacheKey, JSON.stringify(parsed.results));
  return parsed.results;
}

// ── PROMPT 2 : Recommandation personnalisée ───────────────────
export async function getRecommendations(userId: string): Promise<{id: string, title: string, reason: string}[]> {
  const cacheKey = `reco:${userId}:${Date.now().toString().substring(0, 8)}`;
  const cached = getCached(cacheKey);
  if (cached) return JSON.parse(cached);

  const [registrations, favIds, upcoming, profile] = await Promise.all([
    getUserRegistrations(userId),
    getFavorites(userId),
    getUpcomingEvents(),
    getProfile(),
  ]);

  const history = JSON.stringify({
    inscriptions: registrations.map(e => ({ title: e.title, category: e.category, tags: e.tags })),
    favoris: favIds,
    profil: profile ? {
      filiere: profile.filiere,
      annee: profile.annee,
      interets: profile.interets,
    } : null,
  }).substring(0, 2000);

  const upcomingJSON = JSON.stringify(upcoming.map(e => ({
    id: e.id, title: e.title, category: e.category, tags: e.tags, start_date: e.start_date
  }))).substring(0, 3000);

  const system = `Tu es un assistant universitaire. Analyse l'historique et le profil d'un étudiant et suggère 3 événements à venir pertinents.
Tiens compte de la filière, l'année d'études et les centres d'intérêt si disponibles.
Réponds UNIQUEMENT avec du JSON valide sans markdown : {"recommendations":[{"id":"...","title":"...","reason":"Justification courte en français"}]}`;

  const result = await callClaude(system, `Historique et profil étudiant:\n${history}\n\nÉvénements à venir:\n${upcomingJSON}`);
  const parsed = JSON.parse(result);
  saveCache(cacheKey, JSON.stringify(parsed.recommendations));
  return parsed.recommendations;
}

// ── PROMPT 3 : Planification hebdomadaire ────────────────────
export async function planWeek(constraints: string): Promise<{id: string, title: string, start_date: string, note: string}[]> {
  const cacheKey = `plan:${constraints}`;
  const cached = getCached(cacheKey);
  if (cached) return JSON.parse(cached);

  const upcoming = await getUpcomingEvents();
  const eventsJSON = JSON.stringify(upcoming.slice(0, 15).map(e => ({
    id: e.id, title: e.title, start_date: e.start_date,
    end_date: e.end_date, category: e.category
  }))).substring(0, 5000);

  const system = `Tu es un assistant de planning universitaire. L'étudiant décrit ses contraintes horaires.
Propose un planning sans conflit horaire basé sur les événements disponibles.
Réponds UNIQUEMENT avec du JSON valide sans markdown : {"planning":[{"id":"...","title":"...","start_date":"...","note":"Pourquoi cet événement"}],"conflicts_avoided":["..."]}`;

  const result = await callClaude(system, `Contraintes: "${constraints}"\n\nÉvénements disponibles:\n${eventsJSON}`);
  const parsed = JSON.parse(result);
  saveCache(cacheKey, JSON.stringify(parsed.planning));
  return parsed.planning;
}

// ── PROMPT 4 : Questions libres sur le catalogue ─────────────
export async function askCatalog(question: string): Promise<string> {
  const cacheKey = `qa:${question}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const events = await getAllEvents();
  const catalogJSON = JSON.stringify(events.map(e => ({
    title: e.title, category: e.category, start_date: e.start_date,
    location: e.location, description: e.description, tags: e.tags, capacity: e.capacity
  }))).substring(0, 7000);

  const system = `Tu es un assistant universitaire expert du catalogue d'événements.
Réponds à la question de l'étudiant en te basant uniquement sur les données du catalogue.
Réponds en texte naturel, concis (max 200 mots), en français.`;

  const result = await callClaude(system, `Question: "${question}"\n\nCatalogue:\n${catalogJSON}`);
  saveCache(cacheKey, result);
  return result;
}

// ── BONUS : Résumé hebdomadaire ───────────────────────────────
export async function getWeeklySummary(): Promise<string> {
  const cacheKey = `weekly:${new Date().toISOString().substring(0, 10)}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const upcoming = await getUpcomingEvents();

  const now = new Date();
  const endOfWeek = new Date();
  endOfWeek.setDate(now.getDate() + 7);

  const weekEvents = upcoming.filter(e => {
    const eventDate = new Date(e.start_date);
    return eventDate >= now && eventDate <= endOfWeek;
  });

  if (weekEvents.length === 0) {
    return "Aucun événement prévu cette semaine sur le campus.";
  }

  const eventsJSON = JSON.stringify(weekEvents.map(e => ({
    title: e.title, category: e.category,
    start_date: e.start_date, location: e.location,
    description: e.description, capacity: e.capacity
  }))).substring(0, 5000);

  const system = `Tu es un rédacteur pour un campus universitaire.
Génère un digest hebdomadaire engageant et informatif des événements du campus.
Style : chaleureux, dynamique, motivant pour les étudiants.
Structure : une intro accrocheuse, puis présente chaque événement brièvement, termine par un encouragement.
Maximum 300 mots, en français.`;

  const result = await callClaude(system,
    `Génère le digest hebdomadaire pour ces événements:\n${eventsJSON}`
  );
  saveCache(cacheKey, result);
  return result;
}

// ── BONUS : Comparaison de deux événements ────────────────────
export async function compareEvents(event1Id: string, event2Id: string, userId: string): Promise<string> {
  const cacheKey = `compare:${event1Id}:${event2Id}:${userId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const { getEventById } = await import('./events');
  const [e1Results, e2Results, profile] = await Promise.all([
    getEventById(event1Id),
    getEventById(event2Id),
    getProfile(),
  ]);

  if (!e1Results[0] || !e2Results[0]) throw new Error('Événement introuvable');

  const event1 = e1Results[0];
  const event2 = e2Results[0];

  const profileJSON = profile ? JSON.stringify(profile) : 'Aucun profil défini';
  const eventsJSON = JSON.stringify({ event1, event2 });

  const system = `Tu es un assistant universitaire. Compare deux événements et dis lequel correspond le mieux au profil de l'étudiant.
Réponds en texte naturel, structuré, max 200 mots, en français.
Donne une recommandation claire à la fin.`;

  const result = await callClaude(system,
    `Profil étudiant:\n${profileJSON}\n\nÉvénements à comparer:\n${eventsJSON}`
  );
  saveCache(cacheKey, result);
  return result;
}