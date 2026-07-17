import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Linking,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { usePets } from "../../contexts/PetsContext";
import { useAuth } from "../../contexts/AuthContext";
import storage from "../../utils/storage";

// --------------------------
// CONTACT INFO
// --------------------------
const SUPPORT_EMAIL = "support@pawcket.com";
const SUPPORT_PHONE = "+12345678901";
const SUPPORT_WHATSAPP = "+12345678901";

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { pets, isLoading, currentPetIndex, nextPet, previousPet } = usePets();
  const [userData, setUserData] = useState(null);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      if (user) setUserData(user);
      else {
        const storedUser = await storage.getUserData();
        setUserData(storedUser);
      }
    } catch (error) {
      console.error("Error loading user data:", error);
    }
  };

  const handleLogout = async () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  };

  const handleAddPet = () => router.push("/addPet");

  const handlePetDetails = () => {
    if (pets.length > 0) router.push(`/pet/${pets[currentPetIndex].id}`);
  };

  // --------------------------
  // LINKING HANDLERS
  // --------------------------
  const openLink = async (url) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) await Linking.openURL(url);
      else Alert.alert("Error", "Cannot open this link on your device.");
    } catch (err) {
      console.error("Linking error:", err);
      Alert.alert("Error", "Something went wrong.");
    }
  };

  const handleEmailPress = () => openLink(`mailto:${SUPPORT_EMAIL}`);
  const handlePhonePress = () => openLink(`tel:${SUPPORT_PHONE}`);
  const handleWhatsAppPress = () =>
    openLink(`https://wa.me/${SUPPORT_WHATSAPP.replace(/[^\d]/g, "")}`);

  if (isLoading && !userData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4ECDC4" />
      </View>
    );
  }

  const currentPet = pets[currentPetIndex];
  const userAvatar = userData?.profile?.avatarUrl;

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={styles.container}>
        {/* -------- FIXED OWNER CARD (NOT SCROLLING) -------- */}
        <View style={styles.userCard}>
          <View style={styles.userHeader}>
            <View>
              <Text style={styles.label}>Owner Profile:</Text>
              <Text style={styles.userName}>
                {userData?.profile?.fullName || userData?.name}
              </Text>
            </View>

            <TouchableOpacity style={styles.avatarContainer}>
              <Image
                source={
                  userAvatar
                    ? { uri: userAvatar }
                    : require("../../assets/images/profile-avatar.png")
                }
                style={styles.avatar}
              />
            </TouchableOpacity>

            <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
              <Ionicons name="log-out-outline" size={24} color="#FF6B6B" />
            </TouchableOpacity>
          </View>

          {/* Email */}
          <View style={styles.infoRow}>
            <Ionicons name="mail-outline" size={20} color="#FFD93D" />
            <Text style={styles.infoText}>{userData?.email}</Text>
          </View>

          {/* Phone */}
          <View style={styles.infoRow}>
            <Ionicons name="call-outline" size={20} color="#FFD93D" />
            <Text style={styles.infoText}>
              {userData?.profile?.phone || "Not provided"}
            </Text>
          </View>

          {/* Location */}
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={20} color="#FFD93D" />
            <Text style={styles.infoText}>
              {userData?.address?.city && userData?.address?.province
                ? `${userData.address.city}, ${userData.address.province}, ${userData.address.country}`
                : "Not provided"}
            </Text>
          </View>

          <TouchableOpacity style={styles.addPetButton} onPress={handleAddPet}>
            <Text style={styles.addPetButtonText}>Add Pet</Text>
          </TouchableOpacity>
        </View>

        {/* -------- SCROLLABLE PART (PET + SUPPORT) -------- */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* PET CARD */}
          {pets.length > 0 && (
            <View style={styles.petCard}>
              <View style={styles.petCardHeader}>
                <TouchableOpacity onPress={previousPet} style={styles.navButton}>
                  <Ionicons name="chevron-back" size={24} color="#FFF" />
                </TouchableOpacity>

                <View style={styles.petInfo}>
                  <Image
                    source={
                      currentPet?.image?.uri
                        ? { uri: currentPet.image.uri }
                        : currentPet?.image ||
                          require("../../assets/images/profile-avatar.png")
                    }
                    style={styles.petAvatar}
                  />
                  <View>
                    <Text style={styles.petName}>{currentPet?.name}</Text>
                    <Text style={styles.petBreed}>
                      {currentPet?.breed || currentPet?.type}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity onPress={nextPet} style={styles.navButton}>
                  <Ionicons name="chevron-forward" size={24} color="#FFF" />
                </TouchableOpacity>
              </View>

              <View style={styles.petCardFooter}>
                <View style={styles.birthdayRow}>
                  <Ionicons
                    name="calendar-outline"
                    size={16}
                    color="rgba(255,255,255,0.8)"
                  />
                  <Text style={styles.birthdayText}>{currentPet?.birthday}</Text>
                </View>

                <TouchableOpacity
                  style={styles.detailsButton}
                  onPress={handlePetDetails}
                >
                  <Text style={styles.detailsButtonText}>Pet Details</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {pets.length === 0 && (
            <View style={styles.noPetsCard}>
              <Ionicons name="paw-outline" size={48} color="#CCC" />
              <Text style={styles.noPetsText}>No pets added yet</Text>
              <Text style={styles.noPetsSubtext}>
                Add your first pet to get started
              </Text>
            </View>
          )}

          {/* SUPPORT CARD */}
          <View style={styles.supportCard}>
            <Text style={styles.supportTitle}>Contact Pawcket Support</Text>
            <Text style={styles.supportSubtitle}>
              Need help with your bookings, services, or app issues?
            </Text>

            {/* Email */}
            <TouchableOpacity
              style={styles.supportRow}
              onPress={handleEmailPress}
            >
              <Ionicons name="mail-outline" size={20} color="#F4C430" />
              <View style={styles.supportTextGroup}>
                <Text style={styles.supportLabel}>Email</Text>
                <Text style={styles.supportValue}>{SUPPORT_EMAIL}</Text>
              </View>
            </TouchableOpacity>

            {/* WhatsApp */}
            <TouchableOpacity
              style={styles.supportRow}
              onPress={handleWhatsAppPress}
            >
              <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
              <View style={styles.supportTextGroup}>
                <Text style={styles.supportLabel}>WhatsApp</Text>
                <Text style={styles.supportValue}>{SUPPORT_WHATSAPP}</Text>
              </View>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

//
// ---------------- STYLES ----------------
//
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
  },

  logoutButton: {
    padding: 8,
  },

  // fixed top card
  userCard: {
    backgroundColor: "#FFF",
    marginHorizontal: 20,
    marginTop: 20,
    marginBottom: 10,
    padding: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },

  userHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },

  label: {
    fontSize: 14,
    color: "#999",
    marginBottom: 4,
  },

  userName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },

  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#4ECDC4",
    overflow: "hidden",
  },

  avatar: {
    width: "100%",
    height: "100%",
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },

  infoText: {
    marginLeft: 12,
    fontSize: 16,
    color: "#333",
  },

  addPetButton: {
    backgroundColor: "#4ECDC4",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 20,
  },

  addPetButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },

  // scrollable area
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 140,
  },

  petCard: {
    backgroundColor: "#FFD93D",
    marginBottom: 20,
    padding: 20,
    borderRadius: 12,
  },

  petCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },

  navButton: {
    padding: 4,
  },

  petInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
  },

  petAvatar: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: "#FFF",
  },

  petName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFF",
  },

  petBreed: {
    fontSize: 14,
    color: "rgba(255,255,255,0.9)",
  },

  petCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  birthdayRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  birthdayText: {
    marginLeft: 6,
    fontSize: 13,
    color: "#FFF",
  },

  detailsButton: {
    backgroundColor: "rgba(255,255,255,0.9)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },

  detailsButtonText: {
    color: "#FFD93D",
    fontSize: 14,
    fontWeight: "600",
  },

  noPetsCard: {
    backgroundColor: "#FFF",
    marginBottom: 20,
    padding: 40,
    borderRadius: 12,
    alignItems: "center",
  },

  noPetsText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#333",
    marginTop: 12,
  },

  noPetsSubtext: {
    fontSize: 12,
    color: "#888",
  },

  supportCard: {
    backgroundColor: "#FFF3D4",
    marginBottom: 30,
    padding: 20,
    borderRadius: 12,
  },

  supportTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#333",
    marginBottom: 6,
  },

  supportSubtitle: {
    fontSize: 13,
    color: "#666",
    marginBottom: 18,
  },

  supportRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },

  supportTextGroup: {
    marginLeft: 12,
  },

  supportLabel: {
    fontSize: 12,
    color: "#888",
  },

  supportValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
    marginTop: 2,
  },
});
