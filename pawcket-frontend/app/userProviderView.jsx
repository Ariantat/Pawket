import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";

const PLACEHOLDER_IMAGE = require("../assets/images/profile-avatar.png");

export default function UserProviderView() {
  const { providerId } = useLocalSearchParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const getAvatarSource = (profileObj) => {
    if (profileObj?.avatarUrl) {
      return { uri: profileObj.avatarUrl };
    }
    if (profileObj?.email) {
      return {
        uri: `https://api.dicebear.com/7.x/avataaars/png?seed=${profileObj.email}`,
      };
    }
    return PLACEHOLDER_IMAGE;
  };

  const fetchProfile = useCallback(async () => {
    if (!providerId) {
      console.error("Provider ID is missing.");
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await api.getProviderById(providerId);
      setProfile(res);
    } catch (err) {
      console.error("Error fetching provider profile:", err);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [providerId]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProfile();
    setRefreshing(false);
  }, [fetchProfile]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#F4C430" />
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Provider Profile</Text>
          <View style={{ width: 40 }} />
        </View>
        <Text style={styles.noDataText}>Could not load profile data.</Text>
      </SafeAreaView>
    );
  }

  const ratingStars =
    "★".repeat(Math.floor(profile.rating || 0)) +
    "☆".repeat(5 - Math.floor(profile.rating || 0));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Provider Profile</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#F4C430"]}
          />
        }
      >
        <View style={styles.profileCard}>
          <View style={styles.profileHeader}>
            <View style={styles.avatarContainer}>
              <Image
                source={getAvatarSource(profile)}
                style={styles.avatar}
                defaultSource={PLACEHOLDER_IMAGE}
              />
            </View>
            <View style={{ flex: 1, marginLeft: 15 }}>
              <Text style={styles.label}>Service Provider:</Text>
              <Text style={styles.displayName}>{profile.displayName}</Text>
              <Text style={styles.typeText}>{profile.type?.toUpperCase()}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="gift-outline" size={20} color="#FFD93D" />
            <Text style={styles.infoText}>Age: {profile.age || "N/A"}</Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="power-outline" size={20} color="#FFD93D" />
            <Text style={[styles.infoText, { marginRight: 10 }]}>Status:</Text>
            <View
              style={[
                styles.statusPill,
                profile.isActive ? styles.activePill : styles.inactivePill,
              ]}
            >
              <Text style={styles.statusText}>
                {profile.isActive ? "Available" : "Unavailable"}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="star-outline" size={20} color="#FFD93D" />
            <Text style={styles.infoText}>
              {profile.rating?.toFixed(1) || "0.0"}{" "}
              <Text style={{ color: "#FFD93D" }}>{ratingStars}</Text> (
              {profile.rating_count || 0} reviews)
            </Text>
          </View>

          <View style={styles.bioCard}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.bioText}>
              {profile.bio || "No biography available."}
            </Text>
          </View>

          <View style={styles.servicesCard}>
            <Text style={styles.sectionTitle}>Services Provided</Text>
            {profile.services && profile.services.length > 0 ? (
              profile.services.map((service, index) => (
                <View key={index} style={styles.serviceItem}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={18}
                    color="#4ECDC4"
                  />
                  <Text style={styles.serviceText}>{service}</Text>
                </View>
              ))
            ) : (
              <Text style={styles.bioText}>No services listed.</Text>
            )}
          </View>

          <View style={{ marginTop: 20, alignItems: "center" }}>
            <TouchableOpacity
              style={styles.FeedbackButton}
              onPress={() =>
                router.push({
                  pathname: "/feedback/providerFeedback",
                  params: { providerId },
                })
              }
            >
              <Text style={styles.FeedbackButtonText}>View Feedback</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F5F5" },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: "700", color: "#333" },
  scrollContainer: { padding: 20 },
  profileCard: {
    backgroundColor: "#FFF",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#F4C430",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderWidth: 3,
    borderColor: "#FFD93D",
  },
  avatar: { width: "100%", height: "100%", resizeMode: "cover" },
  label: { fontSize: 14, color: "#999", marginBottom: 4 },
  displayName: { fontSize: 24, fontWeight: "bold", color: "#333" },
  typeText: { fontSize: 15, color: "#666", fontWeight: "500", marginTop: 4 },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  infoText: { marginLeft: 12, fontSize: 16, color: "#333" },
  bioCard: {
    backgroundColor: "#FFF",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  servicesCard: {
    backgroundColor: "#FFF",
    padding: 20,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
  },
  bioText: { fontSize: 14, color: "#666", lineHeight: 20 },
  serviceItem: { flexDirection: "row", alignItems: "center", paddingVertical: 5 },
  serviceText: { marginLeft: 10, fontSize: 15, color: "#333" },
  noDataText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    textAlign: "center",
    marginTop: 50,
  },
  FeedbackButton: {
    backgroundColor: "#4ECDC4",
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
  },
  FeedbackButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  statusPill: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  activePill: {
    backgroundColor: "#4ECDC4",
  },
  inactivePill: {
    backgroundColor: "#FF6B6B",
  },
  statusText: {
    color: "#FFF",
    fontWeight: "bold",
  },
});
