import { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { getEventById, Event } from '../../../services/events';
import { isFavorite, toggleFavorite } from '../../../services/favorites';
import { isRegistered, registerToEvent, cancelRegistration,
         getRegistrationCount, isEventFull } from '../../../services/registrations';
import { useAuth } from '../../../context/AuthContext';
import { scheduleEventReminder, cancelEventReminder } from '../../../services/notifications';

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [fav, setFav] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [registrationCount, setRegistrationCount] = useState(0);
  const [full, setFull] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [notificationId, setNotificationId] = useState<string | null>(null);
  const [reminderSet, setReminderSet] = useState(false);

  useEffect(() => {
    if (id) loadData();
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const results = await getEventById(id);
      if (results.length > 0) {
        const e = results[0];
        setEvent(e);

        if (user) {
          const [favStatus, regStatus, count] = await Promise.all([
            isFavorite(user.id, id),
            isRegistered(user.id, id),
            getRegistrationCount(id),
          ]);
          setFav(favStatus);
          setRegistered(regStatus);
          setRegistrationCount(count);
          setFull(await isEventFull(id, e.capacity));
        }
      }
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de charger l\'événement');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!user || !event) return;
    setActionLoading(true);
    try {
      const isNowFav = await toggleFavorite(user.id, event.id);
      setFav(isNowFav);
    } catch (e) {
      Alert.alert('Erreur', 'Action impossible');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleRegistration = async () => {
    if (!user || !event) return;

    const past = new Date(event.start_date) < new Date();
    if (past && !registered) {
      Alert.alert('Inscription impossible', 'Cet événement est déjà passé.');
      return;
    }
    if (full && !registered) {
      Alert.alert('Complet', 'Cet événement est complet.');
      return;
    }

    setActionLoading(true);
    try {
      if (registered) {
        await cancelRegistration(user.id, event.id);
        setRegistered(false);
        setRegistrationCount(prev => prev - 1);
        // Annuler le rappel si inscription annulée
        if (reminderSet && notificationId) {
          await cancelEventReminder(notificationId);
          setReminderSet(false);
          setNotificationId(null);
        }
      } else {
        await registerToEvent(user.id, event.id);
        setRegistered(true);
        setRegistrationCount(prev => prev + 1);
      }
    } catch (e) {
      Alert.alert('Erreur', 'Action impossible');
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleReminder = async () => {
    if (!event) return;
    setActionLoading(true);
    try {
      if (reminderSet && notificationId) {
        await cancelEventReminder(notificationId);
        setReminderSet(false);
        setNotificationId(null);
        Alert.alert('🔕', 'Rappel annulé');
      } else {
        const nid = await scheduleEventReminder(event, 1);
        if (nid) {
          setNotificationId(nid);
          setReminderSet(true);
          Alert.alert('🔔', 'Rappel planifié 1h avant l\'événement !');
        } else {
          Alert.alert('Info', 'Impossible de planifier le rappel (événement trop proche ou passé)');
        }
      }
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de gérer le rappel');
    } finally {
      setActionLoading(false);
    }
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
      weekday: 'long', day: '2-digit', month: 'long',
      year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.centered}>
        <Text style={styles.notFound}>Événement introuvable</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backLink}>← Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const past = new Date(event.start_date) < new Date();
  const canRegister = !past && (!full || registered);

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

      {/* Header */}
      <View style={[styles.header, { backgroundColor: getCategoryColor(event.category) }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{event.category}</Text>
          </View>
          {past && (
            <View style={styles.pastBadge}>
              <Text style={styles.pastBadgeText}>Événement passé</Text>
            </View>
          )}
        </View>
        <Text style={styles.eventTitle}>{event.title}</Text>
      </View>

      <View style={styles.body}>

        {/* Infos principales */}
        <View style={styles.infoCard}>
          <InfoRow icon="📅" label="Début" value={formatDate(event.start_date)} />
          {event.end_date && (
            <InfoRow icon="🏁" label="Fin" value={formatDate(event.end_date)} />
          )}
          <InfoRow icon="📍" label="Lieu" value={event.location} />
          {event.organizer && (
            <InfoRow icon="👤" label="Organisateur" value={event.organizer} />
          )}
          {event.capacity && (
            <InfoRow
              icon="👥"
              label="Places"
              value={`${registrationCount} / ${event.capacity} inscrits${full ? ' — COMPLET' : ''}`}
            />
          )}
          {!event.capacity && (
            <InfoRow icon="👥" label="Inscrits" value={`${registrationCount} personne(s)`} />
          )}
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📋 Description</Text>
          <Text style={styles.description}>{event.description}</Text>
        </View>

        {/* Tags */}
        {event.tags && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🏷️ Tags</Text>
            <View style={styles.tagsRow}>
              {event.tags.split(',').map((tag, i) => (
                <View key={i} style={styles.tag}>
                  <Text style={styles.tagText}>{tag.trim()}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>

          {/* Bouton favori */}
          <TouchableOpacity
            style={[styles.favBtn, fav && styles.favBtnActive]}
            onPress={handleToggleFavorite}
            disabled={actionLoading}
          >
            <Text style={styles.favBtnText}>
              {fav ? '❤️ Retirer des favoris' : '🤍 Ajouter aux favoris'}
            </Text>
          </TouchableOpacity>

          {/* Bouton inscription */}
          <TouchableOpacity
            style={[
              styles.registerBtn,
              registered && styles.registerBtnCancel,
              !canRegister && !registered && styles.registerBtnDisabled,
            ]}
            onPress={handleToggleRegistration}
            disabled={actionLoading || (!canRegister && !registered)}
          >
            {actionLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.registerBtnText}>
                {registered
                  ? '❌ Annuler mon inscription'
                  : past
                  ? '⛔ Événement terminé'
                  : full
                  ? '⛔ Complet'
                  : '✅ S\'inscrire'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Bouton rappel — seulement si inscrit et pas passé */}
          {registered && !past && (
            <TouchableOpacity
              style={[styles.reminderBtn, reminderSet && styles.reminderBtnActive]}
              onPress={handleToggleReminder}
              disabled={actionLoading}
            >
              <Text style={styles.reminderBtnText}>
                {reminderSet ? '🔕 Annuler le rappel' : '🔔 Me rappeler 1h avant'}
              </Text>
            </TouchableOpacity>
          )}

        </View>
      </View>
    </ScrollView>
  );
}

function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4ff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  notFound: { fontSize: 18, color: '#374151', marginBottom: 12 },
  backLink: { color: '#2563eb', fontSize: 15 },
  header: { padding: 20, paddingTop: 50, paddingBottom: 30 },
  backBtn: { marginBottom: 16 },
  backText: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  headerContent: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  categoryBadge: {
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4,
  },
  categoryText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  pastBadge: {
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4,
  },
  pastBadgeText: { color: '#fff', fontSize: 12 },
  eventTitle: { color: '#fff', fontSize: 22, fontWeight: '800', lineHeight: 28 },
  body: { padding: 16 },
  infoCard: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    marginBottom: 16, elevation: 2,
  },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  infoIcon: { fontSize: 18, marginRight: 12, marginTop: 2 },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 11, color: '#9ca3af', fontWeight: '600', textTransform: 'uppercase' },
  infoValue: { fontSize: 14, color: '#111827', fontWeight: '500', marginTop: 2 },
  section: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 16, elevation: 2,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#1e3a8a', marginBottom: 10 },
  description: { fontSize: 15, color: '#374151', lineHeight: 22 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { backgroundColor: '#eff6ff', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  tagText: { color: '#2563eb', fontSize: 13, fontWeight: '600' },
  actions: { gap: 10, marginBottom: 40 },
  favBtn: {
    borderRadius: 12, padding: 14, alignItems: 'center',
    borderWidth: 2, borderColor: '#e5e7eb', backgroundColor: '#fff',
  },
  favBtnActive: { borderColor: '#ef4444', backgroundColor: '#fef2f2' },
  favBtnText: { fontSize: 15, fontWeight: '700', color: '#374151' },
  registerBtn: {
    backgroundColor: '#2563eb', borderRadius: 12, padding: 16, alignItems: 'center',
  },
  registerBtnCancel: { backgroundColor: '#dc2626' },
  registerBtnDisabled: { backgroundColor: '#9ca3af' },
  registerBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  reminderBtn: {
    borderRadius: 12, padding: 14, alignItems: 'center',
    backgroundColor: '#fff', borderWidth: 2, borderColor: '#f59e0b',
  },
  reminderBtnActive: { backgroundColor: '#fef3c7', borderColor: '#d97706' },
  reminderBtnText: { fontSize: 15, fontWeight: '700', color: '#d97706' },
});