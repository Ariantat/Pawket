import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { router, useLocalSearchParams } from "expo-router";
import ApiService from "../services/api";

export default function ResetPassword() {
  const { email } = useLocalSearchParams();
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleResetPassword = async () => {
    // Validation
    if (!token.trim()) {
      Alert.alert("Error", "Please enter the 6-digit reset code");
      return;
    }

    if (token.length !== 6) {
      Alert.alert("Error", "Reset code must be exactly 6 digits");
      return;
    }

    if (!newPassword.trim()) {
      Alert.alert("Error", "Please enter a new password");
      return;
    }

    if (newPassword.length < 8) {
      Alert.alert("Error", "Password must be at least 8 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    try {
      setIsLoading(true);
      await ApiService.resetPassword(token, newPassword);
      
      Alert.alert(
        "Success", 
        "Your password has been reset successfully!",
        [
          { 
            text: "OK", 
            onPress: () => router.replace("/")
          }
        ]
      );
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to reset password");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToLogin = () => {
    router.replace("/");
  };

  const handleResendToken = () => {
    router.push({
      pathname: "/forgotPassword"
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Header */}
        <View style={styles.headerContainer}>
          <Text style={styles.title}>Reset Password</Text>
          <Text style={styles.subtitle}>
          If an account with this email exists, you will receive a password reset email shortly.
          </Text>
          {email && (
            <Text style={styles.emailText}>
              Reset email sent to: {email}
            </Text>
          )}
          <View style={styles.instructionBox}>
            <Text style={styles.instructionText}>
              📧 Check your email (including spam folder) for a message from Pawcket with your 6-digit reset code
            </Text>
          </View>
        </View>

        {/* Input fields */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="6-Digit Reset Code"
            placeholderTextColor="#A8B2C8"
            value={token}
            onChangeText={setToken}
            keyboardType="numeric"
            maxLength={6}
            autoCapitalize="none"
            autoCorrect={false}
          />
          
          <TextInput
            style={styles.input}
            placeholder="New Password"
            placeholderTextColor="#A8B2C8"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TextInput
            style={styles.input}
            placeholder="Confirm New Password"
            placeholderTextColor="#A8B2C8"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {/* Reset Password Button */}
        <TouchableOpacity 
          style={[styles.resetButton, isLoading && styles.resetButtonDisabled]} 
          onPress={handleResetPassword}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.resetButtonText}>Reset Password</Text>
          )}
        </TouchableOpacity>

        {/* Action Links */}
        <View style={styles.linksContainer}>
          <TouchableOpacity onPress={handleResendToken} style={styles.linkButton}>
            <Text style={styles.linkText}>Resend Code</Text>
          </TouchableOpacity>
          
          <TouchableOpacity onPress={handleBackToLogin} style={styles.linkButton}>
            <Text style={styles.linkText}>Back to Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  scrollContainer: {
    flexGrow: 1,
    paddingHorizontal: 30,
    paddingTop: 100,
    paddingBottom: 30,
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#8B4513", // Brown
    textAlign: "center",
    marginBottom: 10,
    fontFamily: Platform.OS === "ios" ? "System" : "Roboto",
  },
  subtitle: {
    fontSize: 16,
    color: "#6C757D",
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  emailText: {
    fontSize: 14,
    color: "#8B4513",
    textAlign: "center",
    fontWeight: "500",
  },
  instructionBox: {
    backgroundColor: "#FFF3CD",
    borderColor: "#F4C430",
    borderWidth: 1,
    borderRadius: 8,
    padding: 15,
    marginTop: 15,
  },
  instructionText: {
    fontSize: 14,
    color: "#8B4513",
    textAlign: "center",
    lineHeight: 20,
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
  resetButton: {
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
  resetButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  resetButtonDisabled: {
    opacity: 0.7,
  },
  linksContainer: {
    alignItems: "center",
    marginTop: 20,
  },
  linkButton: {
    marginVertical: 8,
  },
  linkText: {
    fontSize: 16,
    color: "#F4C430", // Golden yellow
    fontWeight: "600",
  },
});
