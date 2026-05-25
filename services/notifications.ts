import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Event } from './events';

// Configuration de l'affichage des notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Demander les permissions
export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

// Planifier un rappel pour un événement
export async function scheduleEventReminder(
  event: Event,
  hoursBeforeEvent: number = 1
): Promise<string | null> {
  try {
    const granted = await requestNotificationPermissions();
    if (!granted) return null;

    const eventDate = new Date(event.start_date);
    const reminderDate = new Date(eventDate.getTime() - hoursBeforeEvent * 60 * 60 * 1000);

    // Ne pas planifier si la date est passée
    if (reminderDate <= new Date()) return null;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `⏰ Rappel : ${event.title}`,
        body: `Dans ${hoursBeforeEvent}h — ${event.location}`,
        data: { eventId: event.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminderDate,
      },
    });

    return id;
  } catch (e) {
    console.log('Notification error:', e);
    return null;
  }
}

// Annuler le rappel d'un événement
export async function cancelEventReminder(notificationId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

// Annuler tous les rappels
export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}