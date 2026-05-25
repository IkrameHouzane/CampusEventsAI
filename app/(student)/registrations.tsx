import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { getUserRegistrations, cancelRegistration } from '../../services/registrations';
import { Event } from '../../services/events';
import { useAuth } from '../../context/AuthContext';

export default function RegistrationsScreen() {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadRegistrations();
    }, [])
  );

  const loadRegistrations = async () => {
    setLoading(true);
    setError('');
    try {
      if (user) {
        const data = await getUserRegistrations(user.id);
        setEvents(data);
      }
    } catch (e) {
      setError('Impossible de charger vos inscriptions');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = (event: Event) => {
    Alert.alert(
      'Annuler l\'inscription',
      `Voulez-vous annuler votre inscription à "${event.title}" ?`,
      [
        { text: 'Non', style: 'cancel' },
        {
          text: 'Oui, annuler',
          style: 'destructive',
          onPress: async () => {
            try {
              if (user) {
                await cancelRegistration(user.id, event.id);
                setEvents(prev => prev.filter(e => e.id !== event.id));
              }
            } catch (e) {
              Alert.alert('Erreur', 'Impossible d\'annuler l\'inscription');
            }
          }
        }
      ]
    );
  };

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
    const past = isPast(item.start_date);

    return (
      <TouchableOpacity
        style={[styles.card, past && styles.cardPast]}
        onPress={() => router.push({ pathname: '/(student)/event/[id]', params: { id: item.id } })}
        activeOpacity={0.85}
      >
        {/* Header carte */}
        <View style={styles.cardHeader}>
          <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(item.category) }]}>
            <Text style={styles.categoryText}>{item.category}</Text>
          </View>
          {past ? (
            <View style={styles.pastBadge}>
              <Text style={styles.pastBadgeText}>Passé</Text>
            </View>
          ) : (
            <View style={styles.upcomingBadge}>
              <Text style={styles.upcomingBadgeText}>À venir ✓</Text>
            </View>
          )}
        </View>

        {/* Titre */}
        <Text style={styles.eventTitle} numberOfLines={2}>{item.title}</Text>

        {/* Infos */}
        <Text style={styles.eventMeta}>📅 {formatDate(item.start_date)}</Text>
        <Text style={styles.eventMeta}>📍 {item.location}</Text>

        {/* Bouton annuler — seulement si pas passé */}
        {!past && (
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => handleCancel(item)}
          >
            <Text style={styles.cancelBtnText}>❌ Annuler l'inscription</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  // Séparer à venir et passés
  const upcoming = events.filter(e => !isPast(e.start_date));
  const past = events.filter(e => isPast(e.start_date));

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>📋 Mes inscriptions</Text>
        <Text style={styles.headerSub}>{events.length} inscription(s) au total</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} />
      ) : error ? (
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={loadRegistrations} style={styles.retryBtn}>
            <Text style={styles.retryText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : events.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.emptyEmoji}>📭</Text>
          <Text style={styles.emptyText}>Aucune inscription</Text>
          <Text style={styles.emptyHint}>Parcourez le catalogue pour vous inscrire à des événements</Text>
          <TouchableOpacity style={styles.browseBtn} onPress={() => router.back()}>
            <Text style={styles.browseBtnText}>Voir le catalogue</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={[...upcoming, ...past]}
          keyExtractor={item => item.id}
          renderItem={renderEvent}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            upcoming.length > 0 ? (
              <Text style={styles.sectionHeader}>
                ✅ À venir ({upcoming.length})
              </Text>
            ) : null
          }
          ItemSeparatorComponent={() => null}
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
  backBtn: { marginBottom: 12 },
  backText: { color: '#93c5fd', fontSize: 14 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  headerSub: { color: '#93c5fd', fontSize: 12, marginTop: 4 },
  list: { padding: 16, paddingBottom: 40 },
  sectionHeader: {
    fontSize: 14, fontWeight: '700', color: '#374151',
    marginBottom: 12, marginTop: 4,
  },
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    marginBottom: 12, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 4,
  },
  cardPast: { opacity: 0.65 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  categoryBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  categoryText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  pastBadge: {
    backgroundColor: '#f3f4f6', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
  },
  pastBadgeText: { color: '#9ca3af', fontSize: 11, fontWeight: '600' },
  upcomingBadge: {
    backgroundColor: '#dcfce7', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
  },
  upcomingBadgeText: { color: '#16a34a', fontSize: 11, fontWeight: '600' },
  eventTitle: { fontSize: 16, fontWeight: '700', color: '#1e3a8a', marginBottom: 6 },
  eventMeta: { fontSize: 13, color: '#6b7280', marginBottom: 3 },
  cancelBtn: {
    backgroundColor: '#fef2f2', borderRadius: 8, padding: 10,
    alignItems: 'center', marginTop: 10,
    borderWidth: 1, borderColor: '#fecaca',
  },
  cancelBtnText: { color: '#dc2626', fontWeight: '600', fontSize: 13 },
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