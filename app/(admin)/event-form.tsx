import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { createEvent, updateEvent, getEventById, Event } from '../../services/events';

const CATEGORIES = ['Talk', 'Workshop', 'Club', 'Exam', 'Other'];

export default function EventForm() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEditing = !!id;

  // Champs du formulaire
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Event['category']>('Talk');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [location, setLocation] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [capacity, setCapacity] = useState('');
  const [tags, setTags] = useState('');

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(isEditing);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Si modification : charger les données existantes
  useEffect(() => {
    if (isEditing && id) {
      getEventById(id).then(results => {
        if (results.length > 0) {
          const e = results[0];
          setTitle(e.title);
          setDescription(e.description);
          setCategory(e.category);
          setStartDate(e.start_date);
          setEndDate(e.end_date ?? '');
          setLocation(e.location);
          setOrganizer(e.organizer ?? '');
          setCapacity(e.capacity?.toString() ?? '');
          setTags(e.tags ?? '');
        }
        setLoadingData(false);
      });
    }
  }, [id]);

  // Validation
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!title.trim()) newErrors.title = 'Le titre est obligatoire';
    if (!description.trim()) newErrors.description = 'La description est obligatoire';
    if (!startDate.trim()) newErrors.startDate = 'La date de début est obligatoire';
    if (!location.trim()) newErrors.location = 'Le lieu est obligatoire';

    // Format date simple : YYYY-MM-DD HH:MM
    const dateRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
    if (startDate && !dateRegex.test(startDate)) {
      newErrors.startDate = 'Format : AAAA-MM-JJ HH:MM (ex: 2025-06-15 14:00)';
    }

    if (endDate && !dateRegex.test(endDate)) {
      newErrors.endDate = 'Format : AAAA-MM-JJ HH:MM (ex: 2025-06-15 16:00)';
    }

    // Date de fin après date de début
    if (startDate && endDate && dateRegex.test(startDate) && dateRegex.test(endDate)) {
      if (new Date(endDate) <= new Date(startDate)) {
        newErrors.endDate = 'La date de fin doit être après la date de début';
      }
    }

    // Capacité : entier positif
    if (capacity && (isNaN(Number(capacity)) || Number(capacity) <= 0 || !Number.isInteger(Number(capacity)))) {
      newErrors.capacity = 'La capacité doit être un entier positif';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      const eventData = {
        title: title.trim(),
        description: description.trim(),
        category,
        start_date: startDate.trim(),
        end_date: endDate.trim() || undefined,
        location: location.trim(),
        organizer: organizer.trim() || undefined,
        capacity: capacity ? parseInt(capacity) : undefined,
        tags: tags.trim() || undefined,
      };

      if (isEditing && id) {
        await updateEvent(id, eventData);
        Alert.alert('✅ Succès', 'Événement modifié avec succès', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        await createEvent(eventData);
        Alert.alert('✅ Succès', 'Événement créé avec succès', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      }
    } catch (e) {
      Alert.alert('Erreur', 'Une erreur est survenue. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  if (loadingData) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isEditing ? '✏️ Modifier l\'événement' : '➕ Créer un événement'}
        </Text>
      </View>

      <View style={styles.form}>

        {/* Titre */}
        <Text style={styles.label}>Titre *</Text>
        <TextInput
          style={[styles.input, errors.title && styles.inputError]}
          placeholder="Ex: Workshop React Native"
          value={title}
          onChangeText={t => { setTitle(t); setErrors(p => ({ ...p, title: '' })); }}
        />
        {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}

        {/* Description */}
        <Text style={styles.label}>Description *</Text>
        <TextInput
          style={[styles.input, styles.textarea, errors.description && styles.inputError]}
          placeholder="Décrivez l'événement..."
          value={description}
          onChangeText={t => { setDescription(t); setErrors(p => ({ ...p, description: '' })); }}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
        {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}

        {/* Catégorie */}
        <Text style={styles.label}>Catégorie *</Text>
        <View style={styles.categoryRow}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat}
              style={[styles.catChip, category === cat && styles.catChipActive]}
              onPress={() => setCategory(cat as Event['category'])}
            >
              <Text style={[styles.catChipText, category === cat && styles.catChipTextActive]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Date de début */}
        <Text style={styles.label}>Date et heure de début *</Text>
        <TextInput
          style={[styles.input, errors.startDate && styles.inputError]}
          placeholder="AAAA-MM-JJ HH:MM  (ex: 2025-06-15 14:00)"
          value={startDate}
          onChangeText={t => { setStartDate(t); setErrors(p => ({ ...p, startDate: '' })); }}
          keyboardType="default"
        />
        {errors.startDate && <Text style={styles.errorText}>{errors.startDate}</Text>}

        {/* Date de fin */}
        <Text style={styles.label}>Date et heure de fin (optionnel)</Text>
        <TextInput
          style={[styles.input, errors.endDate && styles.inputError]}
          placeholder="AAAA-MM-JJ HH:MM  (ex: 2025-06-15 16:00)"
          value={endDate}
          onChangeText={t => { setEndDate(t); setErrors(p => ({ ...p, endDate: '' })); }}
        />
        {errors.endDate && <Text style={styles.errorText}>{errors.endDate}</Text>}

        {/* Lieu */}
        <Text style={styles.label}>Lieu *</Text>
        <TextInput
          style={[styles.input, errors.location && styles.inputError]}
          placeholder="Ex: Amphithéâtre A, Bâtiment Informatique"
          value={location}
          onChangeText={t => { setLocation(t); setErrors(p => ({ ...p, location: '' })); }}
        />
        {errors.location && <Text style={styles.errorText}>{errors.location}</Text>}

        {/* Organisateur */}
        <Text style={styles.label}>Organisateur (optionnel)</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: Club IA, Département Informatique"
          value={organizer}
          onChangeText={setOrganizer}
        />

        {/* Capacité */}
        <Text style={styles.label}>Capacité maximale (optionnel)</Text>
        <TextInput
          style={[styles.input, errors.capacity && styles.inputError]}
          placeholder="Ex: 50"
          value={capacity}
          onChangeText={t => { setCapacity(t); setErrors(p => ({ ...p, capacity: '' })); }}
          keyboardType="numeric"
        />
        {errors.capacity && <Text style={styles.errorText}>{errors.capacity}</Text>}

        {/* Tags */}
        <Text style={styles.label}>Tags (optionnel)</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: IA, machine learning, python"
          value={tags}
          onChangeText={setTags}
        />
        <Text style={styles.hint}>Séparez les tags par des virgules</Text>

        {/* Bouton soumettre */}
        <TouchableOpacity
          style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.submitBtnText}>
                {isEditing ? '💾 Enregistrer les modifications' : '✅ Créer l\'événement'}
              </Text>
          }
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()}>
          <Text style={styles.cancelBtnText}>Annuler</Text>
        </TouchableOpacity>

      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4ff' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    backgroundColor: '#1e3a8a', padding: 20, paddingTop: 50,
  },
  backBtn: { marginBottom: 8 },
  backText: { color: '#93c5fd', fontSize: 14 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  form: { padding: 16 },
  label: {
    fontSize: 13, fontWeight: '700', color: '#374151',
    marginTop: 16, marginBottom: 6,
  },
  input: {
    backgroundColor: '#fff', borderRadius: 10, padding: 13,
    fontSize: 15, color: '#111827', borderWidth: 1, borderColor: '#e5e7eb',
  },
  inputError: { borderColor: '#ef4444' },
  textarea: { minHeight: 100, textAlignVertical: 'top' },
  errorText: { color: '#dc2626', fontSize: 12, marginTop: 4 },
  hint: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, backgroundColor: '#e5e7eb',
    borderWidth: 1, borderColor: '#d1d5db',
  },
  catChipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  catChipText: { color: '#374151', fontWeight: '600', fontSize: 13 },
  catChipTextActive: { color: '#fff' },
  submitBtn: {
    backgroundColor: '#2563eb', borderRadius: 12,
    padding: 16, alignItems: 'center', marginTop: 24,
  },
  submitBtnDisabled: { backgroundColor: '#93c5fd' },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  cancelBtn: {
    borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 10, marginBottom: 40,
  },
  cancelBtnText: { color: '#6b7280', fontSize: 15 },
});