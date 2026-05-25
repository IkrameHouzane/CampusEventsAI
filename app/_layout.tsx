import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Slot, router } from 'expo-router';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { initDatabase } from '../database/init';
import { requestNotificationPermissions } from '../services/notifications';

// ── Composant interne qui gère les redirections ───────────────
function RootContent() {
  const { user, isLoading } = useAuth();

  // Initialiser SQLite une seule fois au démarrage
  useEffect(() => {
    initDatabase();
    requestNotificationPermissions();
  }, []);

  // Redirection automatique selon l'état de connexion
  useEffect(() => {
    if (isLoading) return; // on attend que AsyncStorage soit lu

    if (!user) {
      router.replace('/(auth)/login');
    } else if (user.role === 'admin') {
      router.replace('/(admin)/');
    } else {
      router.replace('/(student)/');
    }
  }, [user, isLoading]);

  // Pendant le chargement de la session : spinner
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  // Slot = emplacement où expo-router affiche l'écran actuel
  return <Slot />;
}

// ── Layout racine : entoure tout avec AuthProvider ────────────
export default function RootLayout() {
  return (
    <AuthProvider>
      <RootContent />
    </AuthProvider>
  );
}