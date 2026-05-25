import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, TextInput, ActivityIndicator
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { getAllEvents, getUpcomingEvents, getPastEvents, Event } from '../../services/events';
import { getFavorites, toggleFavorite } from '../../services/favorites';
import { useAuth } from '../../context/AuthContext';

const CATEGORIES = ['Tous', 'Talk', 'Workshop', 'Club', 'Exam', 'Other'];

export default function StudentCatalog() {
  const { user, logout } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Tous');
  const [period, setPeriod] = useState<'all' | 'upcoming' | 'past'>('upcoming');

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [period])
  );

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      let data: Event[];
      if (period === 'upcoming') data = await getUpcomingEvents();
      else if (period === 'past') data = await getPastEvents();
      else data = await getAllEvents();

      setEvents(data);

      if (user) {
        const favIds = await getFavorites(user.id);
        setFavorites(favIds);
      }
    } catch (e) {
      setError('Impossible de charger les événements');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async (eventId: string) => {
    if (!user) return;
    const isNowFav = await toggleFavorite(user.id, eventId);
    setFavorites(prev =>
      isNowFav ? [...prev, eventId] : prev.filter(id => id !== eventId)
    );
  };

  // Filtrage local : recherche + catégorie
  const filteredEvents = events.filter(e => {
    const matchSearch = e.title.toLowerCase().includes(search.toLowerCase());
    const matchCategory = selectedCategory === 'Tous' || e.category === selectedCategory;
    return matchSearch && matchCategory;
  });

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'Talk': '#3b82f6', 'Workshop': '#8b5cf6',
      'Club': '#10b981', 'Exam': '#ef4444', 'Other': '#6b7280',
    };
    return colors[category] || '#6b7280';
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const isPast = (dateStr: string) => new Date(dateStr) < new Date();

  const renderEvent = ({ item }: { item: Event }) => {
    const isFav = favorites.includes(item.id);
    const past = isPast(item.start_date);

    return (
      <TouchableOpacity
        style={[styles.card, past && styles.cardPast]}
        onPress={() => router.push({ pathname: '/(student)/event/[id]', params: { id: item.id } })}
        activeOpacity={0.85}
      >
        {/* Header */}
        <View style={styles.cardHeader}>
          <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(item.category) }]}>
            <Text style={styles.categoryText}>{item.category}</Text>
          </View>
          <TouchableOpacity onPress={() => handleToggleFavorite(item.id)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={styles.favIcon}>{isFav ? '❤️' : '🤍'}</Text>
          </TouchableOpacity>
        </View>

        {/* Titre */}
        <Text style={styles.eventTitle} numberOfLines={2}>{item.title}</Text>

        {/* Date et lieu */}
        <Text style={styles.eventMeta}>📅 {formatDate(item.start_date)}</Text>
        <Text style={styles.eventMeta}>📍 {item.location}</Text>

        {/* Description courte */}
        <Text style={styles.eventDesc} numberOfLines={2}>{item.description}</Text>

        {/* Tags */}
        {item.tags && (
          <View style={styles.tagsRow}>
            {item.tags.split(',').slice(0, 3).map((tag, i) => (
              <View key={i} style={styles.tag}>
                <Text style={styles.tagText}>{tag.trim()}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Badge passé */}
        {past && (
          <View style={styles.pastBadge}>
            <Text style={styles.pastBadgeText}>Événement passé</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>🎓 CampusEvents AI</Text>
          <Text style={styles.headerSub}>Bonjour, étudiant !</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.myEventsBtn}
            onPress={() => router.push('/(student)/registrations')}
          >
            <Text style={styles.myEventsBtnText}>Mes inscriptions</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>⏏️</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Barre de recherche */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍 Rechercher un événement..."
          value={search}
          onChangeText={setSearch}
          placeholderTextColor="#9ca3af"
        />
      </View>

      {/* Filtre période */}
      <View style={styles.periodRow}>
        {[
          { key: 'upcoming', label: '📅 À venir' },
          { key: 'all', label: '🗂️ Tous' },
          { key: 'past', label: '⏮️ Passés' },
        ].map(p => (
          <TouchableOpacity
            key={p.key}
            style={[styles.periodChip, period === p.key && styles.periodChipActive]}
            onPress={() => setPeriod(p.key as any)}
          >
            <Text style={[styles.periodChipText, period === p.key && styles.periodChipTextActive]}>
              {p.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Filtre catégorie */}
      <FlatList
        horizontal
        data={CATEGORIES}
        keyExtractor={item => item}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryList}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.catChip, selectedCategory === item && styles.catChipActive]}
            onPress={() => setSelectedCategory(item)}
          >
            <Text style={[styles.catChipText, selectedCategory === item && styles.catChipTextActive]}>
              {item}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* Compteur */}
      <Text style={styles.counter}>{filteredEvents.length} événement(s)</Text>

      {/* États */}
      {loading ? (
        <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} />
      ) : error ? (
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={loadData} style={styles.retryBtn}>
            <Text style={styles.retryText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : filteredEvents.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.emptyText}>Aucun événement trouvé</Text>
          <Text style={styles.emptyHint}>Essayez un autre filtre ou une autre recherche</Text>
        </View>
      ) : (
        <FlatList
          data={filteredEvents}
          keyExtractor={item => item.id}
          renderItem={renderEvent}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Bouton Assistant IA */}
      <TouchableOpacity
        style={styles.aiBtn}
        onPress={() => router.push('/(student)/assistant')}
      >
        <Text style={styles.aiBtnText}>🤖 Assistant IA</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4ff' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#1e3a8a', padding: 20, paddingTop: 50,
  },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  headerSub: { color: '#93c5fd', fontSize: 12, marginTop: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  myEventsBtn: { backgroundColor: '#ffffff22', padding: 8, borderRadius: 8 },
  myEventsBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  logoutBtn: { backgroundColor: '#ffffff22', padding: 8, borderRadius: 8 },
  logoutText: { fontSize: 16 },
  searchContainer: { padding: 12, paddingBottom: 0 },
  searchInput: {
    backgroundColor: '#fff', borderRadius: 10, padding: 12,
    fontSize: 15, borderWidth: 1, borderColor: '#e5e7eb', color: '#111827',
  },
  periodRow: { flexDirection: 'row', paddingHorizontal: 12, paddingTop: 10, gap: 8 },
  periodChip: {
    flex: 1, paddingVertical: 8, borderRadius: 8,
    backgroundColor: '#e5e7eb', alignItems: 'center',
  },
  periodChipActive: { backgroundColor: '#2563eb' },
  periodChipText: { fontSize: 12, color: '#374151', fontWeight: '600' },
  periodChipTextActive: { color: '#fff' },
  categoryList: { paddingHorizontal: 12, paddingVertical: 10, gap: 10 },
  catChip: {
    paddingHorizontal: 14, paddingVertical: 12, borderRadius: 20,
    backgroundColor: '#e5e7eb', borderWidth: 1, borderColor: '#d1d5db',
  },
  catChipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  catChipText: { color: '#374151', fontWeight: '600', fontSize: 13 },
  catChipTextActive: { color: '#fff' },
  counter: { paddingHorizontal: 16, fontSize: 12, color: '#6b7280', marginBottom: 4 },
  list: { paddingHorizontal: 16, paddingBottom: 90 },
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    marginBottom: 12, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 4,
  },
  cardPast: { opacity: 0.7 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  categoryBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  categoryText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  favIcon: { fontSize: 20 },
  eventTitle: { fontSize: 16, fontWeight: '700', color: '#1e3a8a', marginBottom: 6 },
  eventMeta: { fontSize: 13, color: '#6b7280', marginBottom: 3 },
  eventDesc: { fontSize: 13, color: '#374151', marginTop: 6, lineHeight: 18 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  tag: { backgroundColor: '#eff6ff', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  tagText: { color: '#2563eb', fontSize: 11, fontWeight: '600' },
  pastBadge: {
    backgroundColor: '#f3f4f6', borderRadius: 6, paddingHorizontal: 8,
    paddingVertical: 3, alignSelf: 'flex-start', marginTop: 8,
  },
  pastBadgeText: { color: '#9ca3af', fontSize: 11 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  errorText: { color: '#dc2626', fontSize: 15, marginBottom: 12, textAlign: 'center' },
  retryBtn: { backgroundColor: '#2563eb', borderRadius: 8, padding: 12 },
  retryText: { color: '#fff', fontWeight: '600' },
  emptyText: { fontSize: 18, fontWeight: '700', color: '#374151', marginBottom: 8 },
  emptyHint: { color: '#9ca3af', fontSize: 14, textAlign: 'center' },
  aiBtn: {
    position: 'absolute', bottom: 20, right: 20,
    backgroundColor: '#7c3aed', borderRadius: 30,
    paddingHorizontal: 20, paddingVertical: 14,
    elevation: 5, shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8,
  },
  aiBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});