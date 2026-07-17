import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import ApiService from "../services/api";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

export default function ServiceProviderRegisterScreen() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [providerType, setProviderType] = useState("sitter");
  const [bio, setBio] = useState("");
  const [services, setServices] = useState("");
  const [age, setAge] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    if (!firstName || !lastName || !email || !password) {
      Alert.alert("Error", "Please fill all required fields");
      return;
    }

    setIsLoading(true);
    try {
      await ApiService.registerProvider({
        email,
        password,
        displayName: `${firstName} ${lastName}`,
        type: providerType,
        bio,
        age: age ? Number(age) : undefined,
        services: services
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });

      Alert.alert("Registration Successful", "Welcome!", [
        { text: "OK", onPress: () => router.push("/serviceProviderLogin") },
      ]);
    } catch (err) {
      console.log(err);
      Alert.alert("Error", err.message || "Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <StatusBar style="dark" />
        <View style={styles.headerContainer}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={28} color="#F4C430" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Provider Registration</Text>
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
            onChangeText={setEmail}
            style={styles.input}
          />
          <TextInput
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            style={styles.input}
            secureTextEntry
          />
          <TextInput
            placeholder="Age (optional)"
            value={age}
            onChangeText={setAge}
            style={styles.input}
            keyboardType="numeric"
          />
          <TextInput
            placeholder="Bio (optional)"
            value={bio}
            onChangeText={setBio}
            style={styles.input}
          />
          <TextInput
            placeholder="Services (comma separated, optional)"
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
            onPress={handleRegister}
            style={styles.button}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: "#fff" }}>Sign Up</Text>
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
  },
  backButton: { marginRight: 10 },
  headerTitle: { fontSize: 24, fontWeight: "bold", color: "#333" },
  input: { backgroundColor: "#eee", padding: 10, marginBottom: 15, borderRadius: 8 },
  button: { backgroundColor: "#F4C430", padding: 15, alignItems: "center", borderRadius: 8 },
});
