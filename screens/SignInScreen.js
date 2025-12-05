import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Image,
  ScrollView,
  Dimensions,
} from "react-native";
import { useAuth } from "../contexts/AuthContext";

const { width } = Dimensions.get("window");

const OnboardingSignInScreen = () => {
  const { signIn, loading, error } = useAuth();
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollRef = useRef(null);

  const handleGoogleSignIn = async () => {
    try {
      await signIn();
    } catch (err) {
      Alert.alert("Error", "Failed to sign in with Google");
    }
  };

  const slides = [
    {
      key: "one",
      heading: (
        <Text style={{ ...styles.heading, color: "#141212", width: "100%" }}>
          <Text style={{ color: "#6C63FF" }}>Hello</Text>
          {"\n"}There!
        </Text>
      ),
      text: (
        <Text style={styles.text}>
          <Text style={{ fontWeight: 700, fontSize: 22 }}>
            <Text style={{ color: "#6C63FF" }}>Protect </Text>
            your emails
            <Text style={{ color: "#6C63FF" }}> Safely</Text>
          </Text>
          {"\n"}Stay secure from phishing and fraud. Our AI{"\n"}shields your
          inbox instantly.
        </Text>
      ),
      image: require("../assets/slide3.png"),
    },
    {
      key: "two",
      heading: (
        <Text style={{ ...styles.heading, color: "#141212", width: "100%" }}>
          <Text style={{ color: "#6C63FF" }}>Hello</Text>
          {"\n"}There!
        </Text>
      ),
      text: (
        <Text style={styles.text}>
          <Text style={{ fontWeight: 700, fontSize: 22 }}>
            <Text style={{ color: "#6C63FF" }}>Detect </Text>
            threats with
            <Text style={{ color: "#6C63FF" }}> AI</Text>
          </Text>
          {"\n"}Smart analysis spots suspicious emails.{"\n"}Hidden dangers are
          revealed in seconds.
        </Text>
      ),
      image: require("../assets/slide2.png"),
    },
    {
      key: "three",
      heading: (
        <Text style={{ ...styles.heading, color: "#141212", width: "100%" }}>
          <Text style={{ color: "#6C63FF" }}>Hello</Text>
          {"\n"}There!
        </Text>
      ),
      text: (
        <Text style={styles.text}>
          <Text style={{ fontWeight: 700, fontSize: 22 }}>
            <Text style={{ color: "#6C63FF" }}>Protect </Text>
            your emails
            <Text style={{ color: "#6C63FF" }}> Safely</Text>
          </Text>
          {"\n"}Stay secure from phishing and fraud. Our AI{"\n"}shields your
          inbox instantly.
        </Text>
      ),
      image: require("../assets/slide1.png"),
    },
  ];

  const onScroll = (event) => {
    const slideIndex = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrentIndex(slideIndex);
  };

  return (
    <View style={styles.container}>
      {/* Slides */}
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={{ flexGrow: 0 }}
      >
        {slides.map((slide, index) => (
          <View style={styles.slide} key={index}>
            {slide.heading}
            <Image
              source={slide.image}
              style={styles.image}
              resizeMode="contain"
            />
            {slide.text}
          </View>
        ))}
      </ScrollView>

      {/* Dots */}
      <View style={styles.dotsContainer}>
        {slides.map((_, index) => (
          <View
            key={index}
            style={[styles.dot, currentIndex === index && styles.activeDot]}
          />
        ))}
      </View>

      {/* Google Sign In */}
      <View style={styles.bottomContainer}>
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.googleButton, loading && styles.disabledButton]}
          onPress={handleGoogleSignIn}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <View style={styles.googleIcon}>
                <Text style={styles.googleIconText}>G</Text>
              </View>
              <Text style={styles.googleButtonText}>Login with Google</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.instructions}>
          By continuing, you agree to the Privacy Policy and Terms of Service.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    justifyContent: "center",
  },
  slide: {
    width,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  heading: {
    fontSize: 40,
    lineHeight: 45,
    fontWeight: "bold",
    textAlign: "left",
  },
  image: {
    width: width * 0.8,
    height: width * 0.8,
    marginBottom: 30,
  },
  text: {
    fontSize: 16,
    textAlign: "center",
    color: "#141212",
    lineHeight: 24,
  },
  dotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 15,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ccc",
    marginHorizontal: 5,
  },
  activeDot: {
    backgroundColor: "#6C63FF",
    width: 16,
  },
  bottomContainer: {
    paddingHorizontal: 20,
    alignItems: "center",
    marginTop: 50,
  },
  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#6C63FF",
    paddingHorizontal: 20,
    width: "80%",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 25,
    marginBottom: 10,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  disabledButton: {
    backgroundColor: "#ccc",
  },
  googleIcon: {
    width: 24,
    height: 24,
    backgroundColor: "#fff",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  googleIconText: {
    color: "#6C63FF",
    fontWeight: "bold",
    fontSize: 14,
  },
  googleButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  errorContainer: {
    backgroundColor: "#ffebee",
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: "#f44336",
  },
  errorText: {
    color: "#d32f2f",
    fontSize: 14,
    textAlign: "center",
  },
  instructions: {
    fontSize: 12,
    color: "#BEBEBE",
    textAlign: "left",
    marginTop: 5,
    lineHeight: 18,
  },
});

export default OnboardingSignInScreen;
