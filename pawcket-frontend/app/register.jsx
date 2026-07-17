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
import { useAuth } from "../contexts/AuthContext";

export default function RegisterScreen() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const { register, isLoading, clearError } = useAuth();

  const handleRegister = async () => {
    // Basic client-side validation for better UX
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password.trim() || !address.trim()) {
      Alert.alert("Error", "Please fill in required fields");
      return;
    }
    
    if (password.length < 8) {
      Alert.alert("Error", "Password must be at least 8 characters");
      return;
    }

    try {
      clearError();
      
      // Prepare user data according to backend schema
      const userData = {
        email: email.trim(),
        password,
        name: `${firstName.trim()} ${lastName.trim()}`, // Backend expects 'name' field
        phone: phone.trim(),
        profile: {
          fullName: `${firstName.trim()} ${lastName.trim()}`,
          phone: phone.trim(),
        },
        address: {
          line1: address.trim(),
          country: 'Canada', // Default country
        },
      };

      await register(userData);
      Alert.alert("Registration Successful", "Welcome to Pawcket!", [
        { text: "OK", onPress: () => {
          // TODO: Navigate to Dashboard screen instead of login
          
          router.push("/");
        }}
      ]);
    } catch (error) {
      Alert.alert("Registration Failed", error.message);
    }
  };

  const handleBackToLogin = () => {
    router.push("/");
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="dark" />
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header with back button and title */}
        <View style={styles.headerContainer}>
          <TouchableOpacity style={styles.backButton} onPress={handleBackToLogin}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Register Your Pet</Text>
        </View>

        {/* Subtitle */}
        <Text style={styles.subtitle}>Join us for pet care management.</Text>

        {/* Input fields area */}
        <View style={styles.inputContainer}>
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>First name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Robbinson"
              placeholderTextColor="#A8B2C8"
              value={firstName}
              onChangeText={setFirstName}
              autoCapitalize="words"
              autoCorrect={false}
            />
          </View>
          
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Last name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Luca"
              placeholderTextColor="#A8B2C8"
              value={lastName}
              onChangeText={setLastName}
              autoCapitalize="words"
              autoCorrect={false}
            />
          </View>
          
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Email *</Text>
            <TextInput
              style={styles.input}
              placeholder="luca@email.com"
              placeholderTextColor="#A8B2C8"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
          
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Password *</Text>
            <TextInput
              style={styles.input}
              placeholder="**********"
              placeholderTextColor="#A8B2C8"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Text style={styles.passwordHint}>At least 8 characters required.</Text>
          </View>
          
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Phone</Text>
            <TextInput
              style={styles.input}
              placeholder="+1 234 567 8901"
              placeholderTextColor="#A8B2C8"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              autoCorrect={false}
            />
          </View>
          
          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Address *</Text>
            <TextInput
              style={styles.input}
              placeholder="123 Main St, City, Country"
              placeholderTextColor="#A8B2C8"
              value={address}
              onChangeText={setAddress}
              autoCapitalize="words"
              autoCorrect={false}
            />
          </View>
        </View>

        {/* Register button */}
        <TouchableOpacity 
          style={[styles.registerButton, isLoading && styles.registerButtonDisabled]} 
          onPress={handleRegister}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.registerButtonText}>Sign up</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
  },
  backButton: {
    marginRight: 15,
    padding: 5,
  },
  backArrow: {
    fontSize: 24,
    color: "#000000",
    fontWeight: "bold",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#000000",
    flex: 1,
  },
  subtitle: {
    fontSize: 16,
    color: "#8E8E93",
    marginBottom: 25,
    marginLeft: 5,
  },
  inputContainer: {
    marginBottom: 15,
  },
  fieldContainer: {
    marginBottom: 15,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000000",
    marginBottom: 8,
    marginLeft: 5,
  },
  input: {
    height: 50,
    backgroundColor: "#F2F2F7",
    borderRadius: 8,
    paddingHorizontal: 15,
    fontSize: 16,
    color: "#000000",
    borderWidth: 0,
  },
  passwordHint: {
    fontSize: 14,
    color: "#8E8E93",
    marginTop: 5,
    marginLeft: 5,
  },
  registerButton: {
    backgroundColor: "#F4C430", // Golden yellow
    height: 50,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 5,
    marginBottom: 20,
  },
  registerButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "600",
  },
  registerButtonDisabled: {
    opacity: 0.7,
  },
});
