import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  Switch,
  ActivityIndicator,
  Dimensions,
  TextInput,
  Modal,
} from "react-native";
import { useAuth } from "../contexts/AuthContext";
import { sendNotification } from "../utils/notify";
import { updateUserProfile, getUsers } from "../api/authApi";
import AsyncStorage from "@react-native-async-storage/async-storage";

const ProfileScreen = () => {
  const { user, signOut, loading } = useAuth();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [editingField, setEditingField] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [backendUser, setBackendUser] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadBackendUser();
    loadNotificationPreference();
  }, []);

  const loadBackendUser = async () => {
    try {
      const backendUsers = await getUsers();
      if (user && backendUsers.length > 0) {
        const foundUser = backendUsers.find(u => u.email === user.email);
        setBackendUser(foundUser);
      }
    } catch (error) {
      // console.warn("Failed to load backend user:", error);
    }
  };

  const loadNotificationPreference = async () => {
    try {
      if (backendUser && backendUser.notificationsEnabled !== undefined) {
        setNotificationsEnabled(backendUser.notificationsEnabled);
      } else {
        const stored = await AsyncStorage.getItem("@notificationsEnabled");
        if (stored !== null) {
          setNotificationsEnabled(JSON.parse(stored));
        }
      }
    } catch (error) {
      // console.warn("Failed to load notification preference:", error);
    }
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", onPress: signOut, style: "destructive" },
    ]);
  };

  const enableNotifications = async (value) => {
    setNotificationsEnabled(value);
    setSaving(true);
    
    try {
      await AsyncStorage.setItem("@notificationsEnabled", JSON.stringify(value));
      
      if (user) {
        await updateUserProfile({
          googleId: user.id,
          name: user.name,
          email: user.email,
          photo: user.photo,
          phone: backendUser?.phone,
          dob: backendUser?.dob,
          notificationsEnabled: value,
        });
        await loadBackendUser(); 
      }
      
      if (value) {
        sendNotification("Notifications Enabled", "You will receive notifications.");
      } else {
        sendNotification("Notifications Disabled", "You will not receive notifications.");
      }
    } catch (error) {
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (field, currentValue) => {
    setEditingField(field);
    setEditValue(currentValue || "");
  };

  const saveField = async () => {
    if (!user || !backendUser) return;
    
    setSaving(true);
    try {
      const updateData = {
        googleId: user.id,
        name: user.name,
        email: user.email,
        photo: user.photo,
        phone: backendUser.phone,
        dob: backendUser.dob,
        notificationsEnabled: backendUser.notificationsEnabled,
      };
      
      if (editingField === "phone") {
        updateData.phone = editValue;
      } else if (editingField === "dob") {
        updateData.dob = editValue;
      }
      
      const updatedUser = await updateUserProfile(updateData);
      setBackendUser(updatedUser);
      setEditingField(null);
      setEditValue("");
    } catch (error) {
      Alert.alert("Error", "Failed to update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const cancelEditing = () => {
    setEditingField(null);
    setEditValue("");
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6C63FF" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.profileSection}>
        <Image
          source={
            user?.photo
              ? { uri: user.photo }
              : require("../assets/defaultProfile.png")
          }
          style={styles.profileImage}
        />
      </View>

      {/* Details */}
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Full Name</Text>
        <Text style={styles.detailValue}>{user?.name || "Unknown"}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Email Address</Text>
        <Text style={styles.detailValue}>{user?.email || "N/A"}</Text>
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Phone No.</Text>
        {editingField === "phone" ? (
          <View style={styles.editContainer}>
            <TextInput
              style={styles.editInput}
              value={editValue}
              onChangeText={setEditValue}
              placeholder="Enter phone number"
              keyboardType="phone-pad"
            />
            <TouchableOpacity onPress={saveField} style={styles.saveButton}>
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={cancelEditing} style={styles.cancelButton}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => startEditing("phone", backendUser?.phone)}>
            <Text style={styles.detailValue}>
              {backendUser?.phone || "Tap to add"}
            </Text>
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Date of Birth</Text>
        {editingField === "dob" ? (
          <View style={styles.editContainer}>
            <TextInput
              style={styles.editInput}
              value={editValue}
              onChangeText={setEditValue}
              placeholder="YYYY-MM-DD"
            />
            <TouchableOpacity onPress={saveField} style={styles.saveButton}>
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={cancelEditing} style={styles.cancelButton}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity onPress={() => startEditing("dob", backendUser?.dob)}>
            <Text style={styles.detailValue}>
              {backendUser?.dob ? new Date(backendUser.dob).toLocaleDateString() : "Tap to add"}
            </Text>
          </TouchableOpacity>
        )}
      </View>
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>Notifications</Text>
        <Switch
          value={notificationsEnabled}
          onValueChange={enableNotifications}
          disabled={saving}
          thumbColor={notificationsEnabled ? "#6C63FF" : "#f4f3f4"}
          trackColor={{ true: "#D1CCFF", false: "#ccc" }}
        />
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#666",
  },
  profileSection: {
    alignItems: "center",
    marginTop: 30,
    marginBottom: 20,
  },
  profileImage: {
    width: Dimensions.get("window").width * 0.3,
    height: Dimensions.get("window").width * 0.3,
    borderRadius: 500,
  },
  changeText: {
    color: "#6C63FF",
    fontSize: 14,
    marginTop: 8,
    textDecorationLine: "underline",
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#eee",
    paddingVertical: 15,
  },
  detailLabel: {
    fontSize: 16,
    fontWeight: 400,
    color: "#000",
  },
  detailValue: {
    fontSize: 16,
    color: "#BEBEBE",
    textAlign: "right",
    flexShrink: 1,
  },
  logoutButton: {
    backgroundColor: "#f44336",
    paddingVertical: 15,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 30,
    marginBottom: 40,
  },
  logoutText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  editContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  editInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 16,
    marginRight: 8,
  },
  saveButton: {
    backgroundColor: "#6C63FF",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    marginRight: 4,
  },
  saveButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  cancelButton: {
    backgroundColor: "#ccc",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  cancelButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
});

export default ProfileScreen;
