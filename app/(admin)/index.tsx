import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { getAllEvents, deleteEvent, Event } from '../../services/events';
import { useAuth } from '../../context/AuthContext';

export default function AdminHome() {
  const { logout } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadEvents();
    }, [])
  );

  const loadEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAllEvents();
      setEvents(data);
    } catch (e) {
      setError('Impossible de charger les événements');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (event: Event) => {
    Alert.alert(
      'Supprimer l\'événement',
      `Voulez-vous vraiment supprimer "${event.title}" ?\n\nToutes les inscriptions et favoris associés seront supprimés.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteEvent(event.id);
              setEvents(prev => prev.filter(e => e.id !== event.id));
            } catch (e) {
              Alert.alert('Erreur', 'Impossible de supprimer l\'événement');
            }
          }
        }
      ]
    );
  };

  const handleExport = async () => {
    try {
      const { writeAsStringAsync, cacheDirectory } = await import('expo-file-system/legacy');
      const data = JSON.stringify(events, null, 2);
      const fileUri = cacheDirectory + 'campus_events_export.json';
      await writeAsStringAsync(fileUri, data);
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/json',
        dialogTitle: 'Exporter le catalogue',
      });
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'Impossible d\'exporter le catalogue');
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'Talk': '#3b82f6',
      'Workshop': '#8b5cf6',
      'Club': '#10b981',
      'Exam': '#ef4444',
      'Other': '#6b7280',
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

  const renderEvent = ({ item }: { item: Event }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(item.category) }]}>
          <Text style={styles.categoryText}>{item.category}</Text>
        </View>
        <Text style={styles.dateText}>{formatDate(item.start_date)}</Text>
      </View>
      <Text style={styles.eventTitle} numberOfLines={2}>{item.title}</Text>
      <Text style={styles.eventLocation}>📍 {item.location}</Text>
      <Text style={styles.eventDesc} numberOfLines={2}>{item.description}</Text>
      {item.capacity && (
        <Text style={styles.capacity}>👥 Capacité : {item.capacity} personnes</Text>
      )}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => router.push({ pathname: '/(admin)/event-form', params: { id: item.id } })}
        >
          <Text style={styles.editBtnText}>✏️ Modifier</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => handleDelete(item)}
        >
          <Text style={styles.deleteBtnText}>🗑️ Supprimer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>🛠️ Gestion des événements</Text>
          <Text style={styles.headerSub}>{events.length} événement(s) au total</Text>
        </View>
        <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Déconnexion</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.createBtn}
        onPress={() => router.push('/(admin)/event-form')}
      >
        <Text style={styles.createBtnText}>+ Créer un événement</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.exportBtn}
        onPress={handleExport}
      >
        <Text style={styles.exportBtnText}>📤 Exporter le catalogue JSON</Text>
      </TouchableOpacity>

      {loading ? (
        <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} />
      ) : error ? (
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={loadEvents} style={styles.retryBtn}>
            <Text style={styles.retryText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : events.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.emptyText}>Aucun événement pour l'instant</Text>
          <Text style={styles.emptyHint}>Appuie sur "Créer" pour ajouter le premier !</Text>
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
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#1e3a8a', padding: 20, paddingTop: 50,
  },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  headerSub: { color: '#93c5fd', fontSize: 12, marginTop: 2 },
  logoutBtn: { backgroundColor: '#ffffff22', padding: 8, borderRadius: 8 },
  logoutText: { color: '#fff', fontSize: 13 },
  createBtn: {
    backgroundColor: '#2563eb', margin: 16, marginBottom: 8,
    borderRadius: 12, padding: 14, alignItems: 'center',
  },
  createBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  exportBtn: {
    backgroundColor: '#10b981', marginHorizontal: 16, marginBottom: 16,
    borderRadius: 12, padding: 12, alignItems: 'center',
  },
  exportBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  list: { paddingHorizontal: 16, paddingBottom: 20 },
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    marginBottom: 12, elevation: 2,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08, shadowRadius: 4,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  categoryBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  categoryText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  dateText: { color: '#6b7280', fontSize: 12 },
  eventTitle: { fontSize: 16, fontWeight: '700', color: '#1e3a8a', marginBottom: 4 },
  eventLocation: { fontSize: 13, color: '#6b7280', marginBottom: 6 },
  eventDesc: { fontSize: 13, color: '#374151', marginBottom: 8, lineHeight: 18 },
  capacity: { fontSize: 12, color: '#6b7280', marginBottom: 8 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  editBtn: {
    flex: 1, backgroundColor: '#eff6ff', borderRadius: 8,
    padding: 10, alignItems: 'center', borderWidth: 1, borderColor: '#bfdbfe',
  },
  editBtnText: { color: '#2563eb', fontWeight: '600', fontSize: 13 },
  deleteBtn: {
    flex: 1, backgroundColor: '#fef2f2', borderRadius: 8,
    padding: 10, alignItems: 'center', borderWidth: 1, borderColor: '#fecaca',
  },
  deleteBtnText: { color: '#dc2626', fontWeight: '600', fontSize: 13 },
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  errorText: { color: '#dc2626', fontSize: 15, marginBottom: 12, textAlign: 'center' },
  retryBtn: { backgroundColor: '#2563eb', borderRadius: 8, padding: 12 },
  retryText: { color: '#fff', fontWeight: '600' },
  emptyText: { fontSize: 18, fontWeight: '700', color: '#374151', marginBottom: 8 },
  emptyHint: { color: '#9ca3af', fontSize: 14, textAlign: 'center' },
});