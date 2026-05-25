import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  ActivityIndicator, StyleSheet, Alert
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import {
  naturalLanguageSearch, getRecommendations,
  planWeek, askCatalog, getWeeklySummary, compareEvents
} from '../../services/llm';
import { getAllEvents, Event } from '../../services/events';

type Mode = 'search' | 'recommendations' | 'planning' | 'qa' | 'weekly' | 'compare';

type SearchResult = { id: string; title: string; reason: string };
type PlanResult = { id: string; title: string; start_date: string; note: string };

export default function AssistantScreen() {
  const { user } = useAuth();
  const [mode, setMode] = useState<Mode>('search');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [allEvents, setAllEvents] = useState<Event[]>([]);

  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [recoResults, setRecoResults] = useState<SearchResult[]>([]);
  const [planResults, setPlanResults] = useState<PlanResult[]>([]);
  const [qaResult, setQaResult] = useState('');
  const [weeklyResult, setWeeklyResult] = useState('');
  const [compareResult, setCompareResult] = useState('');
  const [event1Id, setEvent1Id] = useState('');
  const [event2Id, setEvent2Id] = useState('');
  const [hasResult, setHasResult] = useState(false);

  useEffect(() => {
    getAllEvents().then(setAllEvents).catch(() => {});
  }, []);

  const resetResults = () => {
    setSearchResults([]);
    setRecoResults([]);
    setPlanResults([]);
    setQaResult('');
    setWeeklyResult('');
    setCompareResult('');
    setEvent1Id('');
    setEvent2Id('');
    setHasResult(false);
    setError('');
  };

  const handleAsk = async () => {
    if (mode !== 'recommendations' && mode !== 'weekly' && mode !== 'compare' && !input.trim()) {
      Alert.alert('Attention', 'Veuillez saisir une question ou une contrainte');
      return;
    }

    if (mode === 'compare' && (!event1Id || !event2Id)) {
      Alert.alert('Attention', 'Veuillez sélectionner deux événements à comparer');
      return;
    }

    if (mode === 'compare' && event1Id === event2Id) {
      Alert.alert('Attention', 'Veuillez sélectionner deux événements différents');
      return;
    }

    setLoading(true);
    resetResults();

    try {
      if (mode === 'search') {
        const results = await naturalLanguageSearch(input.trim());
        setSearchResults(results);
      } else if (mode === 'recommendations') {
        if (!user) return;
        const results = await getRecommendations(user.id);
        setRecoResults(results);
      } else if (mode === 'planning') {
        const results = await planWeek(input.trim());
        setPlanResults(results);
      } else if (mode === 'qa') {
        const result = await askCatalog(input.trim());
        setQaResult(result);
      } else if (mode === 'weekly') {
        const result = await getWeeklySummary();
        setWeeklyResult(result);
      } else if (mode === 'compare') {
        if (!user) return;
        const result = await compareEvents(event1Id, event2Id, user.id);
        setCompareResult(result);
      }
      setHasResult(true);
    } catch (e: any) {
      setError(e.message || 'Erreur réseau ou clé API invalide');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const modes = [
    { key: 'search', label: '🔍 Recherche', placeholder: 'Ex: un atelier sur l\'IA ce weekend...' },
    { key: 'recommendations', label: '⭐ Pour moi', placeholder: '' },
    { key: 'planning', label: '🗓️ Planning', placeholder: 'Ex: j\'ai cours lundi matin, exam jeudi...' },
    { key: 'qa', label: '💬 Question', placeholder: 'Ex: quels clubs sont actifs ce mois-ci ?' },
    { key: 'weekly', label: '📰 Cette semaine', placeholder: '' },
    { key: 'compare', label: '⚖️ Comparer', placeholder: '' },
  ];

  const currentMode = modes.find(m => m.key === mode)!;

  const getButtonText = () => {
    if (mode === 'recommendations') return '✨ Générer mes recommandations';
    if (mode === 'weekly') return '📰 Générer le digest de la semaine';
    if (mode === 'compare') return '⚖️ Comparer ces deux événements';
    return '🚀 Envoyer';
  };

  return (
    <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🤖 Assistant IA</Text>
        <Text style={styles.headerSub}>Propulsé par Groq / Llama</Text>
      </View>

      {/* Avertissement */}
      <View style={styles.warning}>
        <Text style={styles.warningText}>
          ⚠️ Ne soumettez pas de données personnelles ou sensibles
        </Text>
      </View>

      {/* Sélecteur de mode */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.modeRow}
      >
        {modes.map(m => (
          <TouchableOpacity
            key={m.key}
            style={[styles.modeChip, mode === m.key && styles.modeChipActive]}
            onPress={() => { setMode(m.key as Mode); resetResults(); setInput(''); }}
            disabled={loading}
          >
            <Text style={[styles.modeChipText, mode === m.key && styles.modeChipTextActive]}>
              {m.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.body}>

        {/* Description du mode */}
        <View style={styles.modeDesc}>
          {mode === 'search' && (
            <Text style={styles.modeDescText}>
              Décris en langage naturel ce que tu cherches. L'IA trouve les événements pertinents même sans correspondance exacte de mots-clés.
            </Text>
          )}
          {mode === 'recommendations' && (
            <Text style={styles.modeDescText}>
              L'IA analyse ton profil, tes favoris et inscriptions pour te suggérer 3 événements à venir qui correspondent à tes intérêts.
            </Text>
          )}
          {mode === 'planning' && (
            <Text style={styles.modeDescText}>
              Décris tes contraintes horaires. L'IA construit un planning sans conflit pour la semaine.
            </Text>
          )}
          {mode === 'qa' && (
            <Text style={styles.modeDescText}>
              Pose n'importe quelle question sur le catalogue d'événements. L'IA répond en analysant l'ensemble.
            </Text>
          )}
          {mode === 'weekly' && (
            <Text style={styles.modeDescText}>
              L'IA génère un digest hebdomadaire de tous les événements à venir cette semaine sur le campus.
            </Text>
          )}
          {mode === 'compare' && (
            <Text style={styles.modeDescText}>
              Sélectionne deux événements pour que l'IA te dise lequel correspond le mieux à ton profil.
            </Text>
          )}
        </View>

        {/* Champ de saisie normal */}
        {mode !== 'recommendations' && mode !== 'weekly' && mode !== 'compare' && (
          <TextInput
            style={[styles.input, loading && styles.inputDisabled]}
            placeholder={currentMode.placeholder}
            placeholderTextColor="#9ca3af"
            value={input}
            onChangeText={setInput}
            multiline
            editable={!loading}
          />
        )}

        {/* Sélecteur d'événements pour la comparaison */}
        {mode === 'compare' && (
          <View>
            {/* Premier événement */}
            <Text style={styles.label}>① Premier événement</Text>
            {allEvents.length === 0 ? (
              <Text style={styles.noEvents}>Aucun événement disponible</Text>
            ) : (
              allEvents.map(e => (
                <TouchableOpacity
                  key={`e1-${e.id}`}
                  style={[styles.eventOption, event1Id === e.id && styles.eventOptionActive]}
                  onPress={() => setEvent1Id(e.id)}
                  disabled={loading}
                >
                  <Text style={[styles.eventOptionText, event1Id === e.id && styles.eventOptionTextActive]}>
                    {e.title}
                  </Text>
                  <Text style={[styles.eventOptionCat, event1Id === e.id && { color: '#e9d5ff' }]}>
                    {e.category}
                  </Text>
                </TouchableOpacity>
              ))
            )}

            {/* Deuxième événement */}
            <Text style={[styles.label, { marginTop: 16 }]}>② Deuxième événement</Text>
            {allEvents.map(e => (
              <TouchableOpacity
                key={`e2-${e.id}`}
                style={[styles.eventOption, event2Id === e.id && styles.eventOptionActive]}
                onPress={() => setEvent2Id(e.id)}
                disabled={loading}
              >
                <Text style={[styles.eventOptionText, event2Id === e.id && styles.eventOptionTextActive]}>
                  {e.title}
                </Text>
                <Text style={[styles.eventOptionCat, event2Id === e.id && { color: '#e9d5ff' }]}>
                  {e.category}
                </Text>
              </TouchableOpacity>
            ))}

            {/* Résumé sélection */}
            {event1Id && event2Id && (
              <View style={styles.selectionSummary}>
                <Text style={styles.selectionText}>
                  ✅ {allEvents.find(e => e.id === event1Id)?.title}
                </Text>
                <Text style={styles.vs}>VS</Text>
                <Text style={styles.selectionText}>
                  ✅ {allEvents.find(e => e.id === event2Id)?.title}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Bouton envoyer */}
        <TouchableOpacity
          style={[styles.sendBtn, loading && styles.sendBtnDisabled]}
          onPress={handleAsk}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.sendBtnText}>{getButtonText()}</Text>
          }
        </TouchableOpacity>

        {/* Erreur */}
        {error !== '' && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>❌ {error}</Text>
            <TouchableOpacity onPress={handleAsk} style={styles.retryBtn}>
              <Text style={styles.retryText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Résultats — Recherche */}
        {hasResult && mode === 'search' && (
          <View style={styles.results}>
            <Text style={styles.resultsTitle}>
              {searchResults.length > 0
                ? `${searchResults.length} résultat(s) trouvé(s)`
                : 'Aucun résultat trouvé'}
            </Text>
            {searchResults.map((r, i) => (
              <View key={i} style={styles.resultCard}>
                <Text style={styles.resultTitle}>🎯 {r.title}</Text>
                <Text style={styles.resultReason}>{r.reason}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Résultats — Recommandations */}
        {hasResult && mode === 'recommendations' && (
          <View style={styles.results}>
            <Text style={styles.resultsTitle}>
              {recoResults.length > 0
                ? '3 événements recommandés pour toi'
                : 'Pas assez d\'historique pour des recommandations'}
            </Text>
            {recoResults.map((r, i) => (
              <View key={i} style={[styles.resultCard, styles.recoCard]}>
                <Text style={styles.recoNumber}>#{i + 1}</Text>
                <Text style={styles.resultTitle}>⭐ {r.title}</Text>
                <Text style={styles.resultReason}>{r.reason}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Résultats — Planning */}
        {hasResult && mode === 'planning' && (
          <View style={styles.results}>
            <Text style={styles.resultsTitle}>
              {planResults.length > 0
                ? 'Planning suggéré pour la semaine'
                : 'Aucun événement compatible avec tes contraintes'}
            </Text>
            {planResults.map((r, i) => (
              <View key={i} style={[styles.resultCard, styles.planCard]}>
                <Text style={styles.planDate}>📅 {formatDate(r.start_date)}</Text>
                <Text style={styles.resultTitle}>{r.title}</Text>
                <Text style={styles.resultReason}>{r.note}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Résultats — Q&R */}
        {hasResult && mode === 'qa' && qaResult !== '' && (
          <View style={styles.results}>
            <Text style={styles.resultsTitle}>Réponse de l'assistant</Text>
            <View style={styles.qaCard}>
              <Text style={styles.qaText}>{qaResult}</Text>
            </View>
          </View>
        )}

        {/* Résultats — Résumé hebdomadaire */}
        {hasResult && mode === 'weekly' && weeklyResult !== '' && (
          <View style={styles.results}>
            <Text style={styles.resultsTitle}>📰 Digest de la semaine</Text>
            <View style={[styles.qaCard, { borderLeftColor: '#f59e0b' }]}>
              <Text style={styles.qaText}>{weeklyResult}</Text>
            </View>
          </View>
        )}

        {/* Résultats — Comparaison */}
        {hasResult && mode === 'compare' && compareResult !== '' && (
          <View style={styles.results}>
            <Text style={styles.resultsTitle}>⚖️ Résultat de la comparaison</Text>
            <View style={[styles.qaCard, { borderLeftColor: '#8b5cf6' }]}>
              <Text style={styles.qaText}>{compareResult}</Text>
            </View>
          </View>
        )}

      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4ff' },
  header: { backgroundColor: '#7c3aed', padding: 20, paddingTop: 50 },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
  headerSub: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 2 },
  warning: {
    backgroundColor: '#fef9c3', padding: 10, margin: 12,
    borderRadius: 8, borderLeftWidth: 3, borderLeftColor: '#eab308',
  },
  warningText: { color: '#854d0e', fontSize: 12 },
  modeRow: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  modeChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: '#e5e7eb', borderWidth: 1, borderColor: '#d1d5db',
  },
  modeChipActive: { backgroundColor: '#7c3aed', borderColor: '#7c3aed' },
  modeChipText: { color: '#374151', fontWeight: '600', fontSize: 13 },
  modeChipTextActive: { color: '#fff' },
  body: { padding: 12 },
  modeDesc: {
    backgroundColor: '#ede9fe', borderRadius: 10, padding: 12, marginBottom: 12,
  },
  modeDescText: { color: '#5b21b6', fontSize: 13, lineHeight: 18 },
  input: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    fontSize: 15, color: '#111827', borderWidth: 1, borderColor: '#e5e7eb',
    minHeight: 80, textAlignVertical: 'top', marginBottom: 12,
  },
  inputDisabled: { opacity: 0.6 },
  label: { fontSize: 13, fontWeight: '700', color: '#374151', marginBottom: 8 },
  noEvents: { color: '#9ca3af', fontSize: 14, textAlign: 'center', padding: 12 },
  eventOption: {
    backgroundColor: '#fff', borderRadius: 10, padding: 12,
    marginBottom: 6, borderWidth: 1, borderColor: '#e5e7eb',
  },
  eventOptionActive: { backgroundColor: '#7c3aed', borderColor: '#7c3aed' },
  eventOptionText: { color: '#374151', fontSize: 14, fontWeight: '600' },
  eventOptionTextActive: { color: '#fff' },
  eventOptionCat: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
  selectionSummary: {
    backgroundColor: '#ede9fe', borderRadius: 10, padding: 12,
    marginTop: 12, marginBottom: 12, alignItems: 'center',
  },
  selectionText: { color: '#5b21b6', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  vs: { color: '#7c3aed', fontWeight: '800', fontSize: 16, marginVertical: 6 },
  sendBtn: {
    backgroundColor: '#7c3aed', borderRadius: 12,
    padding: 15, alignItems: 'center', marginBottom: 12, marginTop: 12,
  },
  sendBtnDisabled: { backgroundColor: '#c4b5fd' },
  sendBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  errorBox: {
    backgroundColor: '#fef2f2', borderRadius: 10, padding: 14,
    borderLeftWidth: 3, borderLeftColor: '#ef4444', marginBottom: 12,
  },
  errorText: { color: '#dc2626', fontSize: 14, marginBottom: 8 },
  retryBtn: { backgroundColor: '#dc2626', borderRadius: 8, padding: 8, alignSelf: 'flex-start' },
  retryText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  results: { marginTop: 8 },
  resultsTitle: { fontSize: 14, fontWeight: '700', color: '#374151', marginBottom: 12 },
  resultCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 14,
    marginBottom: 10, borderLeftWidth: 3, borderLeftColor: '#7c3aed', elevation: 2,
  },
  recoCard: { borderLeftColor: '#f59e0b' },
  planCard: { borderLeftColor: '#10b981' },
  recoNumber: { fontSize: 20, fontWeight: '800', color: '#f59e0b', marginBottom: 4 },
  planDate: { fontSize: 12, color: '#6b7280', marginBottom: 4, fontWeight: '600' },
  resultTitle: { fontSize: 15, fontWeight: '700', color: '#1e3a8a', marginBottom: 6 },
  resultReason: { fontSize: 13, color: '#6b7280', lineHeight: 18 },
  qaCard: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    borderLeftWidth: 3, borderLeftColor: '#2563eb', elevation: 2,
  },
  qaText: { fontSize: 15, color: '#374151', lineHeight: 22 },
});