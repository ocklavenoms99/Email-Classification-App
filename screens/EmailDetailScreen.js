import React from "react";
import { View, Text, StyleSheet, Image, ScrollView } from "react-native";

const EmailDetailScreen = ({ route }) => {
  const { email } = route.params || {};
  const classification = email?.classification === "FRAUD" ? "FRAUD" : "SAFE";

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.subject} numberOfLines={2}>
        {email?.subject || "No Subject"}
      </Text>

      <View style={styles.badgeRow}>
        <Text
          style={[
            styles.badge,
            classification === "FRAUD" ? styles.fraudBadge : styles.safeBadge,
          ]}
        >
          {classification === "FRAUD" ? "Fraud" : "Safe"}
        </Text>
      </View>

      <View style={styles.headerRow}>
        <Image
          source={require("../assets/defaultProfile.png")}
          style={styles.avatar}
        />
        <View style={{ flex: 1 }}>
          <Text style={styles.sender} numberOfLines={1}>
            {email?.from || "Unknown Sender"}
          </Text>
          <Text style={styles.toMe}>To me</Text>
        </View>
        <Text style={styles.dateText}>
          {email?.date
            ? new Date(email.date).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
              })
            : ""}
        </Text>
      </View>

      <Text style={styles.body}>
        {email?.body || email?.snippet || "No content"}
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    paddingHorizontal: 15,
    paddingTop: 10,
  },
  subject: {
    fontSize: 20,
    fontWeight: "600",
    color: "#000",
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  badge: {
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: "hidden",
    color: "#fff",
  },
  safeBadge: {
    backgroundColor: "#38FF3F",
  },
  fraudBadge: {
    backgroundColor: "#E65A5A",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 10,
  },
  sender: {
    fontSize: 16,
    color: "#000",
  },
  toMe: {
    color: "#9aa0a6",
    fontSize: 12,
  },
  dateText: {
    color: "#9aa0a6",
    fontSize: 12,
    marginLeft: 8,
  },
  body: {
    fontSize: 14,
    color: "#444",
    lineHeight: 20,
  },
});

export default EmailDetailScreen;


