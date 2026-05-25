# 🎓 CampusEvents AI

> Application mobile multiplateforme (Expo / React Native) qui centralise les événements du campus universitaire avec un assistant IA personnalisé.

![React Native](https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Expo](https://img.shields.io/badge/Expo-1B1F23?style=for-the-badge&logo=expo&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-07405E?style=for-the-badge&logo=sqlite&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-FF6B35?style=for-the-badge&logo=groq&logoColor=white)

---

## 🎯 Objectif

CampusEvents AI joue le rôle d'agenda intelligent : un catalogue structuré géré par l'administration, et un assistant IA capable de raisonner sur l'ensemble de ce catalogue pour guider chaque étudiant.

---

## 👥 Rôles

| Rôle | Email | Mot de passe |
|------|-------|--------------|
| Admin | `admin@campus.ma` | `admin123` |
| Étudiant | `etudiant@campus.ma` | `etudiant123` |

---

## 🚀 Fonctionnalités

### Interface Admin
- ✅ Créer / Modifier / Supprimer des événements
- ✅ Formulaire avec validations (date, capacité, champs obligatoires)
- ✅ Export du catalogue en JSON

### Interface Étudiant
- ✅ Catalogue avec recherche et filtres (catégorie, période)
- ✅ Favoris persistants
- ✅ Inscriptions avec règles métier (complet, passé, doublon)
- ✅ Profil enrichi (filière, année, intérêts)
- ✅ Rappels locaux (notifications push)

### 🤖 Assistant IA (6 modes)
| Mode | Description |
|------|-------------|
| 🔍 Recherche | Recherche sémantique en langage naturel |
| ⭐ Pour moi | Recommandations basées sur l'historique et le profil |
| 🗓️ Planning | Planning hebdomadaire sans conflit |
| 💬 Question | Questions ouvertes sur le catalogue |
| 📰 Cette semaine | Digest hebdomadaire des événements |
| ⚖️ Comparer | Comparaison de deux événements selon le profil |

---

## 🛠️ Stack technique

| Technologie | Version | Rôle |
|-------------|---------|------|
| Expo / React Native | SDK 55 | Framework mobile |
| expo-router | v3.5 | Navigation file-based |
| expo-sqlite | v14.0 | Base de données locale |
| React Context API | - | Gestion d'état |
| Groq API / LLaMA 3.3 70B | - | LLM Backend |
| expo-notifications | - | Notifications locales |
| expo-sharing | - | Export fichiers |

---

## 📁 Structure du projet

```
CampusEventsAI/
├── app/
│   ├── _layout.tsx          # Layout racine
│   ├── (auth)/login.tsx     # Écran connexion
│   ├── (admin)/             # Interface admin
│   └── (student)/           # Interface étudiant (5 onglets)
├── database/
│   ├── db.ts                # Singleton SQLite
│   └── init.ts              # Initialisation tables
├── services/
│   ├── events.ts            # CRUD événements
│   ├── favorites.ts         # Gestion favoris
│   ├── registrations.ts     # Gestion inscriptions
│   ├── llm.ts               # Appels IA + cache
│   ├── notifications.ts     # Notifications
│   └── profile.ts           # Profil étudiant
└── context/
    └── AuthContext.tsx      # Auth + session
```

---

## ⚙️ Installation

### Prérequis
- Node.js >= 18
- Expo CLI
- Android Studio (pour l'émulateur)

### 1. Cloner le projet
```bash
git clone https://github.com/TON_USERNAME/CampusEventsAI.git
cd CampusEventsAI
```

### 2. Installer les dépendances
```bash
npm install --legacy-peer-deps
```

### 3. Configurer la clé API
```bash
# Créer le fichier .env
echo "EXPO_PUBLIC_LLM_API_KEY=ta_clé_groq_ici" > .env
```

> Obtenir une clé gratuite sur [console.groq.com](https://console.groq.com)

### 4. Lancer l'application
```bash
# Sur émulateur Android
npx expo run:android

# Ou build cloud via EAS
eas build --platform android --profile preview
```

---

## 🗄️ Base de données

4 tables SQLite avec contraintes relationnelles :

```sql
events        → Catalogue des événements
registrations → Inscriptions (UNIQUE eventId+userId, CASCADE)
favorites     → Favoris (UNIQUE eventId+userId, CASCADE)
llm_results   → Cache des résultats IA
```

---

## 🤖 Architecture IA

Tous les appels LLM sont centralisés dans `services/llm.ts` avec :
- 4 prompts documentés et séparés
- Cache SQLite pour éviter les appels redondants
- Gestion des erreurs (réseau, quota, clé invalide)
- Limite de contexte : 6000-8000 caractères max

---

## 🔐 Sécurité

- Clé API dans `.env` (jamais committée)
- Seuls les champs utiles sont transmis au LLM
- Avertissement utilisateur dans l'écran Assistant

---

## 📱 Démo

L'application peut être installée directement via EAS Build :
```
eas build --platform android --profile preview
```

---

## 🎁 Bonus implémentés

- [x] Profil étudiant enrichi (filière, année, intérêts)
- [x] Comparaison de deux événements par le LLM
- [x] Résumé hebdomadaire automatique
- [x] Rappels locaux (expo-notifications)
- [x] Export JSON du catalogue
- [x] Partage natif Android

---

## 👨‍🎓 Auteur

Projet réalisé dans le cadre du cours de **Développement Mobile**  
Université Abdelmalek Essaâdi — Département Informatique  
Année universitaire 2025/2026