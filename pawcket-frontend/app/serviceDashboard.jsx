import React, { useState, useEffect } from "react";
import { View, Text, ScrollView, StyleSheet, Image, TouchableOpacity, StatusBar, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import storage from "../utils/storage";
import api from "../services/api";

export default function ServiceProviderDashboard() {
  const [jobs, setJobs] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('available');

  const handleLogout = () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            await storage.clearAll();
            router.replace("/serviceProviderLogin");
          },
        },
      ]
    );
  };

  const handleMessageOwner = (ownerId, ownerData) => {
    router.push({
      pathname: '/provider/messages/new',
      params: {
        userId: ownerId,
        userName: ownerData?.profile?.fullName,
        userEmail: ownerData?.email,
      }
    });
  };

  const fetchServiceRequests = async () => {
    try {
      const token = await storage.getProviderToken();
      const providerId = (await storage.getUserData())?.id;

      const res = await api.getOpenServiceRequests();
      const items = res?.items || [];

      const mapped = await Promise.all(items.map(async req => {
        let hasApplied = false;
        if (token && providerId) {
          try {
            const applicants = await api.getRequestApplicants(req._id, token);
            hasApplied = applicants.applicants?.some(a =>
              String(a._id) === String(providerId)
            );
          } catch (err) {
            console.log('Failed to check applicants:', err);
          }
        }

        const ownerEmail = req.owner?.email || 'unknown';
        const avatarUrl = req.owner?.profile?.avatarUrl
          || req.owner?.profile?.avatar
          || `https://api.dicebear.com/7.x/avataaars/png?seed=${ownerEmail}`;

        return {
          id: req._id,
          name: req.owner?.profile?.fullName || "Unknown",
          profileImage: { uri: avatarUrl },
          job: `${req.service_type} | ${new Date(req.start_time).toLocaleString()}`,
          location: req.location_text,
          requested: hasApplied,
        };
      }));

      setJobs(mapped.filter(Boolean));
      setLoading(false);
    } catch (err) {
      console.error("Error fetching service requests:", err);
      Alert.alert("Error", "Failed to load service requests.");
      setLoading(false);
    }
  };

  const fetchAssignments = async () => {
    try {
      const token = await storage.getProviderToken();
      if (!token) return;

      const res = await api.getMyAssignments(token);
      const items = res?.items || [];

      const mapped = items.map(req => {
        const ownerEmail = req.owner?.email || 'unknown';
        const avatarUrl = req.owner?.profile?.avatarUrl
          || req.owner?.profile?.avatar
          || `https://api.dicebear.com/7.x/avataaars/png?seed=${ownerEmail}`;

        return {
          id: req._id,
          name: req.owner?.profile?.fullName || "Unknown",
          profileImage: { uri: avatarUrl },
          job: `${req.service_type} | ${new Date(req.start_time).toLocaleString()}`,
          location: req.location_text,
          status: req.status,
          completionRequested: req.completion_request?.status === 'pending',
          owner: req.owner,
        };
      });

      setAssignments(mapped);
    } catch (err) {
      console.error("Error fetching assignments:", err);
    }
  };

  useEffect(() => {
    if (activeTab === 'available') {
      fetchServiceRequests();
    } else {
      fetchAssignments();
    }
  }, [activeTab]);

  const handleRequest = async (id) => {
    const job = jobs.find((j) => j.id === id);

    try {
      const token = await storage.getProviderToken();
      if (!token) {
        Alert.alert('Error', 'Please log in again');
        router.replace('/serviceProviderLogin');
        return;
      }
      if (!job.requested) {
        await api.applyToServiceRequest(id, token);
        setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, requested: true } : j)));
        Alert.alert('Success', 'Your interest has been submitted!');
      } else {
        Alert.alert(
          'Remove Application',
          'Do you wish to remove your application?',
          [
            { text: 'No', style: 'cancel' },
            {
              text: 'Yes',
              onPress: async () => {
                await api.removeApplication(id, token);
                setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, requested: false } : j)));
                Alert.alert('Success', 'Application removed');
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error('Application error:', error);
      Alert.alert('Error', error.message || 'Failed to process request');
    }
  };

  const handleMarkComplete = async (id) => {
    try {
      const token = await storage.getProviderToken();
      await api.requestCompletion(id, token);
      Alert.alert('Success', 'Completion request sent to owner');
      fetchAssignments();
    } catch (error) {
      Alert.alert('Error', 'Failed to request completion');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View style={styles.header}>
        <Text style={styles.title}>Dashboard</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <TouchableOpacity
    style={{ paddingRight: 20 }}
    onPress={() => router.push("/provider/messagesList")}
    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
  >
    <Ionicons name="chatbubbles-outline" size={28} color="#F4C430" />
  </TouchableOpacity>
          <TouchableOpacity
            style={{ paddingRight: 20 }}
            onPress={handleLogout}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="log-out-outline" size={28} color="#F4C430" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => router.push("/serviceProviderProfile")}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="person-circle-outline" size={36} color="#F4C430" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'available' && styles.activeTab]}
          onPress={() => setActiveTab('available')}
        >
          <Text style={[styles.tabText, activeTab === 'available' && styles.activeTabText]}>
            Available Jobs
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'assignments' && styles.activeTab]}
          onPress={() => setActiveTab('assignments')}
        >
          <Text style={[styles.tabText, activeTab === 'assignments' && styles.activeTabText]}>
            My Assignments
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {loading ? (
          <Text>Loading...</Text>
        ) : activeTab === 'available' ? (
          jobs.length === 0 ? (
            <Text>No open service requests available.</Text>
          ) : (
            jobs.map((job) => (
              <TouchableOpacity
                key={job.id}
                style={styles.jobCard}
                onPress={() => router.push(`/serviceProviderRequestDetail?id=${job.id}`)}
                activeOpacity={0.7}
              >
                <View style={styles.jobHeader}>
                  <Image source={job.profileImage} style={styles.profileImage} />
                  <Text style={styles.userName}>{job.name}</Text>
                </View>
                <Text style={styles.jobDesc}>{job.job}</Text>
                <Text style={styles.location}>Location: {job.location}</Text>
                <TouchableOpacity
                  style={[styles.requestButton, job.requested && styles.requestedButton]}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleRequest(job.id);
                  }}
                >
                  <Text style={styles.requestButtonText}>
                    {job.requested ? "Requested!" : "Interested?"}
                  </Text>
                </TouchableOpacity>
              </TouchableOpacity>
            ))
          )
        ) : (
          assignments.length === 0 ? (
            <Text>No assignments yet.</Text>
          ) : (
            assignments.map((assignment) => (
              <TouchableOpacity
                key={assignment.id}
                style={styles.jobCard}
                onPress={() => router.push(`/serviceProviderRequestDetail?id=${assignment.id}`)}
                activeOpacity={0.7}
              >
                <View style={styles.jobHeader}>
                  <Image source={assignment.profileImage} style={styles.profileImage} />
                  <Text style={styles.userName}>{assignment.name}</Text>
                </View>
                <Text style={styles.jobDesc}>{assignment.job}</Text>
                <Text style={styles.location}>Location: {assignment.location}</Text>

                <View style={styles.statusBadge}>
                  <Text style={styles.statusText}>{assignment.status.toUpperCase()}</Text>
                </View>

                {assignment.status === 'in-progress' && !assignment.completionRequested && (
                  <TouchableOpacity
                    style={styles.completeButton}
                    onPress={(e) => {
                      e.stopPropagation();
                      handleMarkComplete(assignment.id);
                    }}
                  >
                    <Text style={styles.completeButtonText}>Mark Complete</Text>
                  </TouchableOpacity>
                )}
                
                <TouchableOpacity
                  style={styles.messageButton}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleMessageOwner(assignment.owner?._id, assignment.owner);
                  }}
                >
                  <Ionicons name="chatbubble-outline" size={18} color="#4ECDC4" />
                  <Text style={styles.messageButtonText}>Message Owner</Text>
                </TouchableOpacity>

                {assignment.completionRequested && (
                  <Text style={styles.pendingText}>Waiting for owner approval</Text>
                )}
              </TouchableOpacity>
            ))
          )
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  title: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#F4C430',
  },
  tabText: {
    fontSize: 16,
    color: '#666',
  },
  activeTabText: {
    color: '#F4C430',
    fontWeight: 'bold',
  },
  scrollContainer: { padding: 20, paddingBottom: 40 },
  jobCard: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  jobHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  profileImage: { width: 40, height: 40, borderRadius: 20, marginRight: 10 },
  userName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  jobDesc: { fontSize: 14, color: '#666', marginBottom: 5 },
  location: { fontSize: 12, color: '#A8B2C8', marginBottom: 10 },
  statusBadge: {
    backgroundColor: '#F59E0B20',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#F59E0B',
  },
  requestButton: {
    backgroundColor: '#F4C430',
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  requestedButton: { backgroundColor: '#A8A8A8' },
  requestButtonText: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
  completeButton: {
    backgroundColor: '#10B981',
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 8,
  },
  completeButtonText: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
  pendingText: {
    fontSize: 13,
    color: '#F59E0B',
    textAlign: 'center',
    fontStyle: 'italic',
    marginTop: 8,
  },
  messageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E0F7FA',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  messageButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4ECDC4',
  },
});