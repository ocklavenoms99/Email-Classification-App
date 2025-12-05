import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getUsers } from "../api/authApi";

export async function sendNotification(title, body) {
  try {
    let notificationsEnabled = true;
    
    try {
      const backendUsers = await getUsers();
      const currentUser = await AsyncStorage.getItem("@user");
      if (currentUser && backendUsers.length > 0) {
        const userData = JSON.parse(currentUser);
        const backendUser = backendUsers.find(u => u.email === userData.email);
        if (backendUser && backendUser.notificationsEnabled !== undefined) {
          notificationsEnabled = backendUser.notificationsEnabled;
        }
      }
    } catch (error) {
      // console.warn("Failed to check MongoDB notification preference, falling back to AsyncStorage:", error);
      
      const stored = await AsyncStorage.getItem("@notificationsEnabled");
      if (stored !== null) {
        notificationsEnabled = JSON.parse(stored);
      }
    }
    
    if (notificationsEnabled) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
        },
        trigger: null, 
      });
    }
  } catch (error) {
  }
}
