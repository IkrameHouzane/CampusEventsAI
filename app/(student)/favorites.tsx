import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { getFavorites, toggleFavorite } from '../../services/favorites';
import { getEventById, Event } from '../../services/events';
import { useAuth } from '../../context/AuthContext';

export default function FavoritesScreen() {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadFavorites();
    }, [])
  );

  const loadFavorites = async () => {
    setLoading(true);
    setError('');
    try {
      if (!user) return;
      const favIds = await getFavorites(user.id);
      const eventPromises = favIds.map(id => getEventById(id));
      const results = await Promise.all(eventPromises);
      const favEvents = results
        .map(r => r[0])
        .filter(Boolean) as Event[];
      setEvents(favEvents);
    } catch (e) {
      setError('Impossible de charger vos favoris');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFavorite = async (eventId: string) => {
    if (!user) return;
    await toggleFavorite(user.id, eventId);
    setEvents(prev => prev.filter(e => e.id !== eventId));
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'Talk': '#3b82f6', 'Workshop': '#8b5cf6',
      'Club': '#10b981', 'Exam': '#ef4444', 'Other': '#6b7280',
    };
    return colors[category] || '#6b7280';
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const isPast = (dateStr: string) => new Date(dateStr) < new Date();

  const renderEvent = ({ item }: { item: Event }) => {
    const past = isPast(item.start_date);
    return (
      <TouchableOpacity
        style={[styles.card, past && styles.cardPast]}
        onPress={() => router.push({
          pathname: '/(student)/event/[id]',
          params: { id: item.id }
        })}
        activeOpacity={0.85}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.categoryBadge,
            { backgroundColor: getCategoryColor(item.category) }]}>
            <Text style={styles.categoryText}>{item.category}</Text>
          </View>
          <TouchableOpacity
            onPress={() => handleRemoveFavorite(item.id)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.favIcon}>❤️</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.eventTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.eventMeta}>📅 {formatDate(item.start_date)}</Text>
        <Text style={styles.eventMeta}>📍 {item.location}</Text>
        <Text style={styles.eventDesc} numberOfLines={2}>{item.description}</Text>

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
        <Text style={styles.headerTitle}>❤️ Mes Favoris</Text>
        <Text style={styles.headerSub}>{events.length} favori(s)</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} />
      ) : error ? (
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={loadFavorites} style={styles.retryBtn}>
            <Text style={styles.retryText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : events.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.emptyEmoji}>🤍</Text>
          <Text style={styles.emptyText}>Aucun favori</Text>
          <Text style={styles.emptyHint}>
            Appuie sur 🤍 sur un événement pour l'ajouter à tes favoris
          </Text>
          <TouchableOpacity
            style={styles.browseBtn}
            onPress={() => router.push('/(student)/')}
          >
            <Text style={styles.browseBtnText}>Voir le catalogue</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={events}
          keyExtractor={item => item.id}
          renderItem={renderEvent}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4ff' },
  header: {
    backgroundColor: '#1e3a8a', padding: 20, paddingTop: 50,
  },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  headerSub: { color: '#93c5fd', fontSize: 12, marginTop: 4 },
  list: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    marginBottom: 12, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 4,
  },
  cardPast: { opacity: 0.7 },
  cardHeader: {
    flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8,
  },
  categoryBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  categoryText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  favIcon: { fontSize: 20 },
  eventTitle: { fontSize: 16, fontWeight: '700', color: '#1e3a8a', marginBottom: 6 },
  eventMeta: { fontSize: 13, color: '#6b7280', marginBottom: 3 },
  eventDesc: { fontSize: 13, color: '#374151', marginTop: 6, lineHeight: 18 },
  pastBadge: {
    backgroundColor: '#f3f4f6', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 3,
    alignSelf: 'flex-start', marginTop: 8,
  },
  pastBadgeText: { color: '#9ca3af', fontSize: 11 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 18, fontWeight: '700', color: '#374151', marginBottom: 8 },
  emptyHint: { color: '#9ca3af', fontSize: 14, textAlign: 'center', marginBottom: 20 },
  browseBtn: { backgroundColor: '#2563eb', borderRadius: 10, padding: 14 },
  browseBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  errorText: { color: '#dc2626', fontSize: 15, marginBottom: 12 },
  retryBtn: { backgroundColor: '#2563eb', borderRadius: 8, padding: 12 },
  retryText: { color: '#fff', fontWeight: '600' },
});