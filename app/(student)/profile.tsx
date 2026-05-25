import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, Alert, ScrollView, ActivityIndicator
} from 'react-native';
import { getProfile, saveProfile, Profile } from '../../services/profile';
import { useAuth } from '../../context/AuthContext';

const FILIERES = ['Informatique', 'Mathématiques', 'Physique', 'Économie', 'Droit', 'Autre'];
const ANNEES = ['1ère année', '2ème année', '3ème année', 'Master 1', 'Master 2', 'Doctorat'];

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [filiere, setFiliere] = useState('');
  const [annee, setAnnee] = useState('');
  const [interets, setInterets] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getProfile().then(p => {
      if (p) {
        setFiliere(p.filiere);
        setAnnee(p.annee);
        setInterets(p.interets);
      }
      setLoading(false);
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveProfile({ filiere, annee, interets });
      Alert.alert('✅ Succès', 'Profil sauvegardé ! Vos recommandations seront plus pertinentes.');
    } catch (e) {
      Alert.alert('Erreur', 'Impossible de sauvegarder le profil');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 100 }} />;

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>👤 Mon Profil</Text>
        <Text style={styles.headerSub}>{user?.email}</Text>
      </View>

      <View style={styles.body}>
        {/* Info */}
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            💡 Ces informations améliorent la pertinence de vos recommandations IA
          </Text>
        </View>

        {/* Filière */}
        <Text style={styles.label}>Filière</Text>
        <View style={styles.chipsRow}>
          {FILIERES.map(f => (
            <TouchableOpacity
              key={f}
              style={[styles.chip, filiere === f && styles.chipActive]}
              onPress={() => setFiliere(f)}
            >
              <Text style={[styles.chipText, filiere === f && styles.chipTextActive]}>
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Année */}
        <Text style={styles.label}>Année d'études</Text>
        <View style={styles.chipsRow}>
          {ANNEES.map(a => (
            <TouchableOpacity
              key={a}
              style={[styles.chip, annee === a && styles.chipActive]}
              onPress={() => setAnnee(a)}
            >
              <Text style={[styles.chipText, annee === a && styles.chipTextActive]}>
                {a}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Centres d'intérêt */}
        <Text style={styles.label}>Centres d'intérêt</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex: intelligence artificielle, développement web, data science..."
          value={interets}
          onChangeText={setInterets}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
        <Text style={styles.hint}>Séparés par des virgules</Text>

        {/* Bouton sauvegarder */}
        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveBtnText}>💾 Sauvegarder mon profil</Text>
          }
        </TouchableOpacity>

        {/* Déconnexion */}
        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Text style={styles.logoutText}>⏏️ Se déconnecter</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4ff' },
  header: { backgroundColor: '#1e3a8a', padding: 20, paddingTop: 50 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  headerSub: { color: '#93c5fd', fontSize: 13, marginTop: 4 },
  body: { padding: 16 },
  infoBox: {
    backgroundColor: '#eff6ff', borderRadius: 10, padding: 12,
    marginBottom: 20, borderLeftWidth: 3, borderLeftColor: '#2563eb',
  },
  infoText: { color: '#1e40af', fontSize: 13, lineHeight: 18 },
  label: { fontSize: 14, fontWeight: '700', color: '#374151', marginBottom: 8, marginTop: 16 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
    backgroundColor: '#e5e7eb', borderWidth: 1, borderColor: '#d1d5db',
  },
  chipActive: { backgroundColor: '#2563eb', borderColor: '#2563eb' },
  chipText: { color: '#374151', fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  input: {
    backgroundColor: '#fff', borderRadius: 10, padding: 12,
    fontSize: 14, color: '#111827', borderWidth: 1, borderColor: '#e5e7eb',
    minHeight: 80, marginTop: 4,
  },
  hint: { color: '#9ca3af', fontSize: 12, marginTop: 4 },
  saveBtn: {
    backgroundColor: '#2563eb', borderRadius: 12,
    padding: 15, alignItems: 'center', marginTop: 24,
  },
  saveBtnDisabled: { backgroundColor: '#93c5fd' },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  logoutBtn: {
    borderRadius: 12, padding: 14, alignItems: 'center',
    marginTop: 12, marginBottom: 40,
    borderWidth: 1, borderColor: '#e5e7eb',
  },
  logoutText: { color: '#6b7280', fontSize: 15 },
});