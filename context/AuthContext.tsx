import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ── Les 2 comptes préconfigurés ──────────────────────────────
const USERS: Record<string, { password: string; role: 'admin' | 'student'; id: string }> = {
  'admin@campus.ma': {
    password: 'admin123',
    role: 'admin',
    id: 'admin-1',
  },
  'etudiant@campus.ma': {
    password: 'etudiant123',
    role: 'student',
    id: 'student-1',
  },
};

// ── Types ─────────────────────────────────────────────────────
type User = {
  email: string;
  role: 'admin' | 'student';
  id: string;
};

type AuthContextType = {
  user: User | null;        // null = personne connecté
  isLoading: boolean;       // true pendant qu'on vérifie la session sauvegardée
  login: (email: string, password: string) => boolean;
  logout: () => void;
};

// ── Création du contexte ──────────────────────────────────────
const AuthContext = createContext<AuthContextType | null>(null);

// ── Provider : entoure toute l'app ───────────────────────────
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true); // on attend de lire AsyncStorage

  // Au démarrage : on vérifie si une session existe déjà
  useEffect(() => {
    AsyncStorage.getItem('session')
      .then(data => {
        if (data) {
          setUser(JSON.parse(data)); // session trouvée → on reconnecte automatiquement
        }
      })
      .finally(() => setIsLoading(false)); // dans tous les cas, on arrête le chargement
  }, []);

  // Connexion : vérifie email + mot de passe
  const login = (email: string, password: string): boolean => {
    const found = USERS[email.toLowerCase().trim()];
    if (found && found.password === password) {
      const userData: User = { email, role: found.role, id: found.id };
      setUser(userData);
      AsyncStorage.setItem('session', JSON.stringify(userData)); // sauvegarde la session
      return true;
    }
    return false; // mauvais identifiants
  };

  // Déconnexion : efface tout
  const logout = () => {
    setUser(null);
    AsyncStorage.removeItem('session');
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Hook personnalisé : utiliser le contexte facilement ───────
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé dans un AuthProvider');
  }
  return context;
}