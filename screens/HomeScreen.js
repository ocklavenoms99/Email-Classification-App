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
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../contexts/AuthContext";
import { useNavigation } from "@react-navigation/native";

const filters = ["All", "Fraud", "Safe", "Week", "Month"];

const HomeScreen = () => {
  const navigation = useNavigation();
  const { user, emails, emailsLoading, fetchEmails } = useAuth();
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (user) {
      fetchEmails();
    }
  }, [user]);

  const onRefresh = () => {
    if (user) {
      fetchEmails();
    }
  };

  const sortedEmails = [...emails].sort((a, b) => {
    const ad = a?.date ? new Date(a.date).getTime() : 0;
    const bd = b?.date ? new Date(b.date).getTime() : 0;
    return bd - ad;
  });

  const filteredEmails = sortedEmails.filter((email) => {
    if (
      search &&
      !email.subject.toLowerCase().includes(search.toLowerCase()) &&
      !email.from.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }

    const classification = email.classification;
    if (selectedFilter === "Fraud" && classification !== "FRAUD") return false;
    if (selectedFilter === "Safe" && classification !== "SAFE") return false;

    const emailDate = new Date(email.date);
    const now = new Date();

    if (selectedFilter === "Week") {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(now.getDate() - 7);
      if (emailDate < sevenDaysAgo) return false;
    }

    if (selectedFilter === "Month") {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(now.getDate() - 30);
      if (emailDate < thirtyDaysAgo) return false;
    }

    return true;
  });


  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={emailsLoading}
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
          placeholder="Search Mails"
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
        {filters.map((item) => (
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

      <View style={styles.emailList}>
        {filteredEmails.map((email, index) => (
          <TouchableOpacity
            key={email._id || email.id || index}
            style={styles.emailCard}
            onPress={() => navigation.navigate("EmailDetail", { email })}
            activeOpacity={0.8}
          >
            <Image
              source={
                email.avatar
                  ? { uri: email.avatar } 
                  : require("../assets/defaultProfile.png") 
              }
              style={styles.avatar}
            />

            <View style={styles.emailContent}>
              <View style={styles.emailHeader}>
                <Text style={styles.senderName} numberOfLines={1}>
                  {email.from}
                </Text>
                <Text
                  style={[
                    styles.tag,
                    email.classification === "FRAUD" ? styles.fraudTag : styles.safeTag,
                  ]}
                >
                  {email.classification === "FRAUD" ? "Fraud" : "Safe"}
                </Text>
              </View>
              <Text style={styles.emailSubject} numberOfLines={1}>
                {email.subject}
              </Text>
              <Text style={styles.emailSnippet} numberOfLines={1}>
                {email.snippet}
              </Text>
            </View>
            <Text style={styles.dateText}>
              {new Date(email.date).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
              })}
            </Text>
          </TouchableOpacity>
        ))}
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
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    marginLeft: 10,
    color: "#000",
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
    alignItems: "center",
    justifyContent: "center",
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
  emailList: {
    gap: 10,
  },
  emailCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderColor: "#BEBEBE",
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 5,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
  },
  emailContent: {
    flex: 1,
  },
  emailHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 2,
  },
  senderName: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000",
    marginRight: 6,
    width: "70%",
  },
  tag: {
    fontSize: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    overflow: "hidden",
    textTransform: "uppercase",
  },
  safeTag: {
    color: "#E6F4EA",
    backgroundColor: "#38FF3F",
  },
  fraudTag: {
    backgroundColor: "#E65A5A",
    color: "#fff",
  },
  emailSubject: {
    fontSize: 13,
    fontWeight: "500",
    color: "#000",
  },
  emailSnippet: {
    fontSize: 11,
    color: "#BEBEBE",
  },
  dateText: {
    fontSize: 10,
    color: "#BEBEBE",
    marginLeft: 8,
    alignSelf: "flex-start",
  },
});

export default HomeScreen;
