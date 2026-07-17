import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  TouchableOpacity,
  StatusBar,
  Alert
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

export default function ServiceProviderDashboard() {

    const handleLogout = () => {
      Alert.alert(
        "Logout",
        "Are you sure you want to logout?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Logout",
            style: "destructive",
            onPress: () => {
              router.replace("/serviceProviderLogin");
            },
          },
        ]
      );
    };

  // Dummy job postings
  const [jobs, setJobs] = useState([
    {
      id: 1,
      name: "Alice Johnson",
      profileImage: require("../assets/images/profile-avatar.png"),
      job: "Dog Walk | Evening",
      location: "Downtown",
      requested: false,
    },
    {
      id: 2,
      name: "Bob Smith",
      profileImage: require("../assets/images/profile-avatar.png"),
      job: "Cat Sitting | Morning",
      location: "Uptown",
      requested: false,
    },
    {
      id: 3,
      name: "Carol White",
      profileImage: require("../assets/images/profile-avatar.png"),
      job: "Pet Grooming | Afternoon",
      location: "Midtown",
      requested: false,
    },
  ]);

const handleRequest = (id) => {
  const job = jobs.find((j) => j.id === id);

  if (!job.requested) {
    // If not requested, mark as requested
    setJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, requested: true } : j))
    );
  } else {
    // If already requested, ask for confirmation to remove
    Alert.alert(
      "Remove Application",
      "Do you wish to remove your application?",
      [
        { text: "No", style: "cancel" },
        {
          text: "Yes",
          onPress: () =>
            setJobs((prev) =>
              prev.map((j) => (j.id === id ? { ...j, requested: false } : j))
            ),
        },
      ]
    );
  }
};

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* Header / Navbar */}
      <View style={styles.header}>
        <Text style={styles.title}>Dashboard</Text>

         <View style={{ flexDirection: "row", alignItems: "center" }}>
            <TouchableOpacity
              style={{ marginRight: 15 }}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={28} color="#F4C430" />
            </TouchableOpacity>

        <TouchableOpacity
          style={styles.profileButton}
          onPress={() => router.push("/serviceProviderProfile")}
        >
          <Ionicons name="person-circle-outline" size={36} color="#F4C430" />
        </TouchableOpacity>
      </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {jobs.map((job) => (
          <View key={job.id} style={styles.jobCard}>
            <View style={styles.jobHeader}>
              <Image source={job.profileImage} style={styles.profileImage} />
              <Text style={styles.userName}>{job.name}</Text>
            </View>
            <Text style={styles.jobDesc}>{job.job}</Text>
            <Text style={styles.location}>Location: {job.location}</Text>
            <TouchableOpacity
              style={[
                styles.requestButton,
                job.requested && styles.requestedButton,
              ]}
              onPress={() => handleRequest(job.id)}
            >
              <Text style={styles.requestButtonText}>
                {job.requested ? "Requested!" : "Interested?"}
              </Text>
            </TouchableOpacity>

          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F5F5" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E9ECEF",
  },
  title: { fontSize: 24, fontWeight: "bold", color: "#333" },
  profileButton: {},
  scrollContainer: { padding: 20, paddingBottom: 40 },
  jobCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  jobHeader: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  profileImage: { width: 40, height: 40, borderRadius: 20, marginRight: 10 },
  userName: { fontSize: 16, fontWeight: "bold", color: "#333" },
  jobDesc: { fontSize: 14, color: "#666", marginBottom: 5 },
  location: { fontSize: 12, color: "#A8B2C8", marginBottom: 10 },
  requestButton: {
    backgroundColor: "#F4C430",
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  requestedButton: {
    backgroundColor: "#A8A8A8",
  },
  requestButtonText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#fff",
  },
});
