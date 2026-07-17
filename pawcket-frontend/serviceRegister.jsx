// src/screens/RegisterScreen.jsx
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

export default function RegisterScreen() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [providerType, setProviderType] = useState("sitter"); // radio selection
  const [bio, setBio] = useState(""); // optional
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password.trim() || !address.trim()) {
      Alert.alert("Error", "Please fill in required fields");
      return;
    }
    if (password.length < 8) {
      Alert.alert("Error", "Password must be at least 8 characters");
      return;
    }

    setIsLoading(true);
    try {
      // Register user via auth service
      const authData = await ApiService.register({
        email: email.trim(),
        password,
        profile: {
          fullName: `${firstName.trim()} ${lastName.trim()}`,
          phone: phone.trim(),
        },
        address: { line1: address.trim(), country: "Canada" },
        role: providerType,
      });

      Alert.alert("Registration Successful", "Welcome!", [
        { text: "OK", onPress: () => router.push("/") },
      ]);
    } catch (err) {
      console.log(err);
      Alert.alert("Error", err.message || "Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerContainer}>
          <TouchableOpacity onPress={() => router.push("/serviceProviderLogin")} style={styles.backButton}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Provider Registration</Text>
        </View>

        <View style={styles.inputContainer}>
          <TextInput style={styles.input} placeholder="First name *" value={firstName} onChangeText={setFirstName} />
          <TextInput style={styles.input} placeholder="Last name *" value={lastName} onChangeText={setLastName} />
          <TextInput style={styles.input} placeholder="Email *" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <TextInput style={styles.input} placeholder="Password *" value={password} onChangeText={setPassword} secureTextEntry />
          <TextInput style={styles.input} placeholder="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <TextInput style={styles.input} placeholder="Address *" value={address} onChangeText={setAddress} />

          <Text style={styles.fieldLabel}>Provider Type *</Text>
          <View style={styles.radioContainer}>
            {["sitter", "walker"].map((type) => (
              <TouchableOpacity key={type} style={styles.radioOption} onPress={() => setProviderType(type)}>
                <View style={[styles.radioCircle, providerType === type && styles.radioSelected]} />
                <Text style={styles.radioLabel}>{type.charAt(0).toUpperCase() + type.slice(1)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput style={styles.input} placeholder="Bio (optional)" value={bio} onChangeText={setBio} />
        </View>

        <TouchableOpacity
          style={[styles.registerButton, isLoading && styles.registerButtonDisabled]}
          onPress={handleRegister}
          disabled={isLoading}
        >
          {isLoading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.registerButtonText}>Sign Up</Text>}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  scrollContainer: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 60, paddingBottom: 40 },
  headerContainer: { flexDirection: "row", alignItems: "center", marginBottom: 25 },
  backButton: { marginRight: 15, padding: 5 },
  backArrow: { fontSize: 24, fontWeight: "bold" },
  headerTitle: { fontSize: 24, fontWeight: "bold", flex: 1 },
  inputContainer: { marginBottom: 15 },
  input: { height: 50, backgroundColor: "#F2F2F7", borderRadius: 8, paddingHorizontal: 15, fontSize: 16, color: "#000", marginBottom: 15 },
  fieldLabel: { fontSize: 16, fontWeight: "600", marginBottom: 8 },
  radioContainer: { flexDirection: "row", marginBottom: 15 },
  radioOption: { flexDirection: "row", alignItems: "center", marginRight: 20 },
  radioCircle: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: "#333", marginRight: 6 },
  radioSelected: { backgroundColor: "#333" },
  radioLabel: { fontSize: 16 },
  registerButton: { backgroundColor: "#F4C430", height: 50, borderRadius: 8, justifyContent: "center", alignItems: "center", marginTop: 5, marginBottom: 20 },
  registerButtonText: { color: "#fff", fontSize: 18, fontWeight: "600" },
  registerButtonDisabled: { opacity: 0.7 },
});
