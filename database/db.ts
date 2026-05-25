import { openDatabaseSync } from 'expo-sqlite';

const db = openDatabaseSync('campus_events.db');
export default db;