import React, { useState, useEffect } from "react";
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
  Image,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";
import { useAuth } from "../contexts/AuthContext";
import ApiService from "../services/api";
import storage from "../utils/storage";

export default function ServiceProviderLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login, isLoading, clearError, isAuthenticated } = useAuth();

  // Auto-redirect if user is already authenticated
  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      router.replace("/serviceDashboard");
    }
  }, [isAuthenticated, isLoading]);

  // Show loading screen while checking authentication
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="dark" />
        <Image
          source={require("../assets/images/login.png")}
          style={styles.loadingLogo}
          resizeMode="contain"
        />
        <ActivityIndicator size="large" color="#F4C430" style={styles.loadingSpinner} />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

const handleLogin = async () => {
  if (!email.trim() || !password.trim()) {
    Alert.alert("Error", "Please enter email and password");
    return;
  }

  try {
    const data = await ApiService.loginProvider({ email, password });
    const { token, provider } = data;

    if (!token) {
      Alert.alert("Login Failed", "Invalid credentials");
      return;
    }

    await storage.saveProviderToken(token);
    await storage.saveUserData({ id: provider.id }); // Changed from provider._id
    
    Alert.alert("Login Successful", "Redirecting to Service Dashboard...");
    router.replace("/serviceDashboard");
  } catch (err) {
    console.log(err);
    Alert.alert("Login Failed", err.message || "Unable to login");
  }
};
  const handleRegister = () => {
    router.push("/serviceRegister");
  };

  const goToUserLogin = () => {
    router.replace("/index");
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
        {/* Top-right User Login button */}
        <View style={styles.topRightContainer}>
          <TouchableOpacity style={styles.userLoginButton} onPress={() => router.push("/")}>
            <Text style={styles.userLoginText}>User Login</Text>
          </TouchableOpacity>
        </View>

        {/* Top illustration area */}
        <View style={styles.imageContainer}>
          <Image
            source={require("../assets/images/login.png")}
            style={styles.petImage}
            resizeMode="contain"
          />
        </View>

        {/* Welcome text */}
        <View style={styles.welcomeContainer}>
          <Text style={styles.welcomeText}>Service Providers Welcome!</Text>
        </View>

        {/* Input fields area */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#A8B2C8"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#A8B2C8"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {/* Login button */}
        <TouchableOpacity
          style={[styles.loginButton, isLoading && styles.loginButtonDisabled]}
          onPress={handleLogin}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.loginButtonText}>Login</Text>
          )}
        </TouchableOpacity>

        {/* Forgot Password link */}
        <View style={styles.forgotPasswordContainer}>
          <TouchableOpacity onPress={() => router.push("/forgotPassword")}>
            <Text style={styles.forgotPasswordLink}>Forgot Password?</Text>
          </TouchableOpacity>
        </View>

        {/* Register link */}
        <View style={styles.registerContainer}>
          <Text style={styles.registerText}>Don&apos;t have an account? </Text>
          <TouchableOpacity onPress={handleRegister}>
            <Text style={styles.registerLink}>Register</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingLogo: {
    width: 150,
    height: 150,
    marginBottom: 30,
  },
  loadingSpinner: {
    marginBottom: 20,
  },
  loadingText: {
    fontSize: 16,
    color: "#666",
    fontWeight: "500",
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 30,
    paddingTop: 60,
  },
  topRightContainer: {
    alignItems: "flex-end",
    marginBottom: 10,
  },
  userLoginButton: {
    backgroundColor: "#000",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  userLoginText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  imageContainer: {
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
  },
  petImage: {
    width: 280,
    height: 210,
  },
  welcomeContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  welcomeText: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#8B4513", // Brown
    textAlign: "center",
    fontFamily: Platform.OS === "ios" ? "System" : "Roboto",
  },
  inputContainer: {
    marginBottom: 30,
  },
  input: {
    height: 55,
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    paddingHorizontal: 20,
    fontSize: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E9ECEF",
    color: "#495057",
  },
  loginButton: {
    backgroundColor: "#F4C430", // Golden yellow
    height: 55,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  loginButtonDisabled: {
    opacity: 0.7,
  },
  forgotPasswordContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  forgotPasswordLink: {
    fontSize: 16,
    color: "#F4C430", // Golden yellow
    fontWeight: "600",
  },
  registerContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 30,
  },
  registerText: {
    fontSize: 16,
    color: "#6C757D",
  },
  registerLink: {
    fontSize: 16,
    color: "#F4C430", // Golden yellow
    fontWeight: "600",
  },
});
