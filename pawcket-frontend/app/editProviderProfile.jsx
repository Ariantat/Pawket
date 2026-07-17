import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import storage from "../utils/storage";
import ApiService from "../services/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

export default function editProviderProfile() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [providerType, setProviderType] = useState("sitter");
  const [bio, setBio] = useState("");
  const [services, setServices] = useState("");
  const [age, setAge] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = await storage.getProviderToken();
        if (!token) throw new Error("No auth token found");
        const profile = await ApiService.getProviderProfile(token);
        const [first, ...rest] = profile.displayName.split(" ");
        setFirstName(first);
        setLastName(rest.join(" "));
        setEmail(profile.email);
        setProviderType(profile.type);
        setBio(profile.bio || "");
        setServices((profile.services || []).join(", "));
        setAge(profile.age?.toString() || "");
      } catch (err) {
        console.error(err);
        Alert.alert("Error", "Failed to load profile data");
        router.back();
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleUpdate = async () => {
    if (!firstName || !lastName) {
      Alert.alert("Error", "Please enter your full name");
      return;
    }
    setIsSubmitting(true);
    try {
      const token = await storage.getProviderToken();
      if (!token) throw new Error("No auth token found");
      await ApiService.updateProviderProfile(token, {
        displayName: `${firstName} ${lastName}`,
        type: providerType,
        bio,
        age: age ? Number(age) : undefined,
        services: services
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      Alert.alert("Profile Updated", "Your profile has been updated", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err) {
      console.log(err);
      Alert.alert("Error", err.message || "Failed to update profile");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#F4C430" />
        <Text>Loading profile...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <StatusBar style="dark" />
        <View style={styles.headerContainer}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={28} color="#333" />
          </TouchableOpacity>
          <Text style={styles.header}>Edit Profile</Text>
        </View>

        <ScrollView contentContainerStyle={{ padding: 20, flexGrow: 1 }}>
          <TextInput
            placeholder="First Name"
            value={firstName}
            onChangeText={setFirstName}
            style={styles.input}
          />
          <TextInput
            placeholder="Last Name"
            value={lastName}
            onChangeText={setLastName}
            style={styles.input}
          />
          <TextInput
            placeholder="Email"
            value={email}
            style={styles.input}
            editable={false}
          />
          <TextInput
            placeholder="Age"
            value={age}
            onChangeText={setAge}
            style={styles.input}
            keyboardType="numeric"
          />
          <TextInput
            placeholder="Bio"
            value={bio}
            onChangeText={setBio}
            style={styles.input}
          />
          <TextInput
            placeholder="Services (comma separated)"
            value={services}
            onChangeText={setServices}
            style={styles.input}
          />

          <View style={{ flexDirection: "row", marginVertical: 10 }}>
            {["sitter", "walker"].map((type) => (
              <TouchableOpacity
                key={type}
                onPress={() => setProviderType(type)}
                style={{ marginRight: 20 }}
              >
                <Text
                  style={{
                    color: providerType === type ? "blue" : "black",
                    fontWeight: providerType === type ? "bold" : "normal",
                  }}
                >
                  {type.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            onPress={handleUpdate}
            style={styles.button}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: "#fff" }}>Update Profile</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#fff",
  },
  backButton: {
    marginRight: 10,
  },
  header: { fontSize: 24, fontWeight: "bold", color: "#333" },
  input: { backgroundColor: "#eee", padding: 10, marginBottom: 15, borderRadius: 8 },
  button: { backgroundColor: "#F4C430", padding: 15, alignItems: "center", borderRadius: 8 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
});
