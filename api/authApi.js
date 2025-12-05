import Constants from "expo-constants";
import { Platform } from "react-native";

const getDefaultApiUrl = () => {
  const host = Platform.OS === "android" ? "10.0.2.2" : "localhost";
  return `http://${host}:5000`;
};

const API_URL =  (Constants?.expoConfig?.extra && Constants.expoConfig.extra.API_URL) ||
  Constants?.manifestExtra?.API_URL ||
  getDefaultApiUrl();

export const createOrUpdateUser = async (userData) => {
  try {
    const res = await fetch(`${API_URL}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    });
    if (!res.ok) throw new Error(`Error ${res.status}`);
    return await res.json();
  } catch (err) {
    throw err;
  }
};

export const updateUserProfile = async (userData) => {
  try {
    const res = await fetch(`${API_URL}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userData),
    });
    if (!res.ok) throw new Error(`Error ${res.status}`);
    return await res.json();
  } catch (err) {
    throw err;
  }
};

export const getUsers = async () => {
  try {
    const res = await fetch(`${API_URL}/users`);
    if (!res.ok) throw new Error(`Error ${res.status}`);
    return await res.json();
  } catch (err) {
    throw err;
  }
};

export const uploadEmails = async (emails, userEmail, userId) => {
  try {
    const res = await fetch(`${API_URL}/emails/upload`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emails, userEmail, userId }),
    });
    if (!res.ok) throw new Error(`Error ${res.status}`);
    return await res.json();
  } catch (err) {
    throw err;
  }
};

export const getEmailsFromDB = async (userId) => {
  try {
    const res = await fetch(`${API_URL}/emails/${userId}`);
    if (!res.ok) throw new Error(`Error ${res.status}`);
    return await res.json();
  } catch (err) {
    throw err;
  }
};

export const createNotification = async (notificationData) => {
  try {
    const res = await fetch(`${API_URL}/notifications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(notificationData),
    });
    if (!res.ok) throw new Error(`Error ${res.status}`);
    return await res.json();
  } catch (err) {
    throw err;
  }
};

export const getNotificationsByUser = async (userId, filters = {}) => {
  try {
    const queryParams = new URLSearchParams();
    if (filters.limit) queryParams.append("limit", filters.limit);
    if (filters.offset) queryParams.append("offset", filters.offset);
    if (filters.type) queryParams.append("type", filters.type);
    if (filters.isRead !== undefined) queryParams.append("isRead", filters.isRead);

    const url = `${API_URL}/notifications/user/${userId}${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Error ${res.status}`);
    return await res.json();
  } catch (err) {
    throw err;
  }
};

export const markNotificationAsRead = async (notificationId, userId) => {
  try {
    const res = await fetch(`${API_URL}/notifications/${notificationId}/read`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    if (!res.ok) throw new Error(`Error ${res.status}`);
    return await res.json();
  } catch (err) {
    throw err;
  }
};

export const markAllNotificationsAsRead = async (userId) => {
  try {
    const res = await fetch(`${API_URL}/notifications/mark-all-read`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    if (!res.ok) throw new Error(`Error ${res.status}`);
    return await res.json();
  } catch (err) {
    throw err;
  }
};

export const deleteNotification = async (notificationId, userId) => {
  try {
    const res = await fetch(`${API_URL}/notifications/${notificationId}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    if (!res.ok) throw new Error(`Error ${res.status}`);
    return await res.json();
  } catch (err) {
    throw err;
  }
};

export const aiPredict = async (text) => {
  try {
    const res = await fetch(`${API_URL}/ai/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!res.ok) throw new Error(`Error ${res.status}`);
    return await res.json(); // { probability, label }
  } catch (err) {
    throw err;
  }
};