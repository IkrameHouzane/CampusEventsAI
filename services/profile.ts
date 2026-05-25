import AsyncStorage from '@react-native-async-storage/async-storage';

export type Profile = {
  filiere: string;
  annee: string;
  interets: string;
};

const PROFILE_KEY = 'student_profile';

export async function getProfile(): Promise<Profile | null> {
  try {
    const data = await AsyncStorage.getItem(PROFILE_KEY);
    return data ? JSON.parse(data) : null;
  } catch { return null; }
}

export async function saveProfile(profile: Profile): Promise<void> {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}