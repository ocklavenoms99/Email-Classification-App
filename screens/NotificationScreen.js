import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  TextInput,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../contexts/AuthContext";
import {
  getNotificationsByUser,
  markNotificationAsRead,
  getUsers,
} from "../api/authApi";
const image1 = require("../assets/notification1.png"); 
const image2 = require("../assets/notification2.png"); 

const filtersList = ["All", "Unread", "This Week", "This Month"];

const NotificationsScreen = () => {
  const { user } = useAuth();
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendUserId, setBackendUserId] = useState(null);

  useEffect(() => {
    loadBackendUserId();
  }, [user]);

  useEffect(() => {
    if (backendUserId) {
      loadNotifications();
    }
  }, [backendUserId, selectedFilter]);

  const loadBackendUserId = async () => {
    try {
      const backendUsers = await getUsers();
      if (user && backendUsers.length > 0) {
        const foundUser = backendUsers.find((u) => u.email === user.email);
        setBackendUserId(foundUser?._id);
      }
    } catch (error) {
       // console.warn("Failed to load backend user ID:", error);
    }
  };

  const loadNotifications = async () => {
    if (!backendUserId) return;

    try {
      setLoading(true);
      const filters = {};

      if (selectedFilter === "Unread") {
        filters.isRead = false;
      }

      const response = await getNotificationsByUser(backendUserId, filters);
      const fetched = response.notifications || [];

      const sorted = fetched.sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );

      setNotifications(sorted);
    } catch (error) {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const handleNotificationPress = async (notification) => {
    if (!notification.isRead && backendUserId) {
      try {
        await markNotificationAsRead(notification._id, backendUserId);
        setNotifications((prev) =>
          prev.map((n) =>
            n._id === notification._id ? { ...n, isRead: true } : n
          )
        );
      } catch (error) {
      }
    }
  };

  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const filteredNotifications = notifications.filter((notif) => {
    if (
      search &&
      !notif.title?.toLowerCase().includes(search.toLowerCase()) &&
      !notif.message?.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }

    if (selectedFilter === "Unread" && notif.isRead) {
      return false;
    }

    const createdAt = new Date(notif.createdAt);
    if (selectedFilter === "This Week" && createdAt < startOfWeek) {
      return false;
    }
    if (selectedFilter === "This Month" && createdAt < startOfMonth) {
      return false;
    }

    return true;
  });

  if (loading) {
    return (
      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={true}
            onRefresh={() => {}}
            colors={["#6C63FF"]}
          />
        }
      >
        <View style={styles.searchBar}>
          <Ionicons
            name="search"
            size={20}
            color="#aaa"
            style={{ marginHorizontal: 5 }}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search Notifications"
            placeholderTextColor="#aaa"
            value=""
            editable={false}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filters}
        >
          {filtersList.map((item) => (
            <TouchableOpacity
              key={item}
              style={styles.filterChip}
              disabled={true}
            >
              <Text style={styles.filterText}>
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.notificationList}>
          {[1, 2, 3].map((index) => (
            <View key={index} style={styles.notificationCard}>
              <View style={styles.avatarContainer}>
                <View style={[styles.avatar, { backgroundColor: "#f0f0f0" }]} />
              </View>
              <View style={styles.notificationContent}>
                <View style={styles.notificationHeader}>
                  <View style={[styles.title, { backgroundColor: "#f0f0f0", height: 16, borderRadius: 4 }]} />
                </View>
                <View style={[styles.message, { backgroundColor: "#f0f0f0", height: 14, borderRadius: 4, marginTop: 4 }]} />
                <View style={[styles.message, { backgroundColor: "#f0f0f0", height: 14, borderRadius: 4, marginTop: 2, width: "60%" }]} />
              </View>
              <View style={[styles.dateText, { backgroundColor: "#f0f0f0", height: 12, borderRadius: 4, width: 40 }]} />
            </View>
          ))}
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={["#6C63FF"]}
        />
      }
    >
      <View style={styles.searchBar}>
        <Ionicons
          name="search"
          size={20}
          color="#aaa"
          style={{ marginHorizontal: 5 }}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search Notifications"
          placeholderTextColor="#aaa"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filters}
      >
        {filtersList.map((item) => (
          <TouchableOpacity
            key={item}
            style={[
              styles.filterChip,
              selectedFilter === item && styles.filterChipActive,
            ]}
            onPress={() => setSelectedFilter(item)}
          >
            <Text
              style={[
                styles.filterText,
                selectedFilter === item && styles.filterTextActive,
              ]}
            >
              {item}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.notificationList}>
        {filteredNotifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No notifications found</Text>
          </View>
        ) : (
          filteredNotifications.map((notif) => {
            const notifImage =
              notif.metadata?.classification?.toUpperCase() === "SAFE"
                ? image1
                : image2;

            return (
              <TouchableOpacity
                key={notif._id}
                style={[
                  styles.notificationCard,
                  !notif.isRead && styles.unreadCard,
                ]}
                onPress={() => handleNotificationPress(notif)}
                activeOpacity={0.7}
              >
                <View style={styles.avatarContainer}>
                  <Image source={notifImage} style={styles.avatar} />
                </View>
                <View style={styles.notificationContent}>
                  <View style={styles.notificationHeader}>
                    <Text style={styles.title} numberOfLines={1}>
                      {notif.title}
                    </Text>
                  </View>
                  <Text style={styles.message} numberOfLines={2}>
                    {notif.message}
                  </Text>
                  {notif.metadata?.classification && (
                    <Text style={styles.classificationText}>
                      Classification: {notif.metadata.classification}
                      {notif.metadata.probability &&
                        ` (${notif.metadata.probability}%)`}
                    </Text>
                  )}
                </View>
                <Text style={styles.dateText}>
                  {new Date(notif.createdAt).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                  })}
                </Text>
              </TouchableOpacity>
            );
          })
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 15,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderColor: "#BEBEBE",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderRadius: 50,
    paddingHorizontal: 10,
    marginBottom: 10,
    height: 56,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: "#000",
  },
  filters: {
    flexDirection: "row",
    marginBottom: 15,
  },
  filterChip: {
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 32,
    borderColor: "#BEBEBE",
    borderWidth: 1,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: "#6C63FF",
    borderColor: "#6C63FF",
    borderWidth: 1,
  },
  filterText: {
    color: "#BEBEBE",
    fontSize: 14,
  },
  filterTextActive: {
    color: "#fff",
    fontWeight: "600",
  },
  notificationList: {
    gap: 10,
  },
  notificationCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderColor: "#BEBEBE",
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 5,
  },
  avatarContainer: {
    borderRadius: 500,
    borderWidth: 1,
    borderColor: "#eee",
    padding: 8,
    marginRight: 10,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 500,
    padding: 10,
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
  },
  title: {
    fontSize: 14,
    color: "#000",
    marginRight: 6,
    width: "70%",
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#6C63FF",
  },
  message: {
    fontSize: 13,
    color: "#BEBEBE",
  },
  dateText: {
    fontSize: 10,
    color: "#BEBEBE",
    marginLeft: 8,
    alignSelf: "flex-start",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 16,
    color: "#BEBEBE",
  },
  unreadCard: {
    backgroundColor: "#f8f9ff",
    borderColor: "#6C63FF",
  },
  classificationText: {
    fontSize: 11,
    color: "#6C63FF",
    marginTop: 2,
    fontWeight: "500",
  },
});

export default NotificationsScreen;
