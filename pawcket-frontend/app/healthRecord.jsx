import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import apiService from '../services/api';
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from "../contexts/AuthContext";
import { usePets } from "../contexts/PetsContext";


export default function HealthRecord() {
  const { user, token } = useAuth();
  const {
    pets,
    isLoading: isPetsLoading,
    currentPet,
    currentPetIndex,
    hasPets,
    fetchPets: refreshPets,
    nextPet,
    previousPet,
    selectPet
  } = usePets();

  const userName = user?.profile?.fullName || "Loading...";
  const userAvatar = user?.profile?.avatarUrl;

  // Only health records state - pets come from context
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [existingRecords, setExistingRecords] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isRecordsLoading, setIsRecordsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);


  // Only fetch health records (pets are handled by context)
  useEffect(() => {
    if (currentPet && token) {
      fetchMedicalDocuments(currentPet.id);
    } else {
      setExistingRecords([]); // Clear records if no pet selected
    }
  }, [currentPet, token]);


  // Fetch medical documents
  const fetchMedicalDocuments = async (petId = currentPet?.id) => {
    if (!petId) return;

    try {
      setIsRecordsLoading(true);
      // Fetch medical documents for the current pet
      const data = await apiService.getMedicalDocumentsByPet(currentPet?.id, token);

      const transformedRecords = data.map(doc => ({
        id: doc._id,
        name: doc.filename || 'Unnamed Document',
        type: doc.mimeType,
        kind: doc.kind,
        checked: true,
        uploadDate: doc.createdAt,
        size: doc.size,
      }));

      setExistingRecords(transformedRecords);
    } catch (error) {
      console.error('Error fetching documents:', error);
      Alert.alert('Error', error.message || 'Failed to load health records');
    } finally {
      setIsRecordsLoading(false);
      setRefreshing(false);
    }
  };



  // Pull to refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      refreshPets(),
      fetchMedicalDocuments()
    ]);
    setRefreshing(false);
  };

  // Later on, we ned to navigate back to dashboard
  // Use tabs as the main dashboard temporarily
  const handleBackToDashboard = () => {
    router.push("/(tabs)/dashboard");
  };

  const selectFile = async () => {
    try {
      // Allow multiple file selection
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
        multiple: true,
      });

      
      if (!result.canceled && result.assets) {
        // Map selected files to include necessary info
        const newFiles = result.assets.map((asset, index) => ({
          id: Date.now() + index,
          name: asset.name,
          uri: asset.uri,
          type: asset.mimeType,
          size: asset.size,
        }));

        setSelectedFiles(prev => [...prev, ...newFiles]);
      }
    } catch (error) {
      console.error('Error selecting file:', error);
      Alert.alert('Error', 'Failed to select file');
    }
  };

  // Handle removing a selected file before upload
  const removeSelectedFile = (fileId) => {
    setSelectedFiles(prev => prev.filter(file => file.id !== fileId));
  };

  // Upload selected files
  const handleUpload = async () => {
    if (!currentPet || !currentPet.id) {
      Alert.alert("No Pet Selected", "Please select a pet before uploading health records");
      return;
    }

    if (!selectedFiles.length) {
      Alert.alert("No Files", "Please select at least one file to upload");
      return;
    }

    try {
      setIsUploading(true);

      for (const file of selectedFiles) {
        // Upload each file using the API service
        await apiService.uploadMedicalDocument(file, currentPet.id, token);
      }

      Alert.alert("Success", "Files uploaded successfully!");
      setSelectedFiles([]);
      await fetchMedicalDocuments();
    } catch (error) {
      console.error("Upload error:", error);
      Alert.alert("Error", error.message || "Failed to upload files");
    } finally {
      setIsUploading(false);
    }
  };

  // Delete a document
  const handleDelete = async (recordId) => {
    Alert.alert(
      'Delete Document',
      'Are you sure you want to delete this health record?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiService.deleteMedicalDocument(recordId, token);
              setExistingRecords(prev =>
                prev.filter(record => record.id !== recordId)
              );
              Alert.alert('Success', 'Document deleted successfully');
            } catch (error) {
              console.error('Delete error:', error);
              Alert.alert('Error', error.message || 'Failed to delete document');
            }
          },
        },
      ]
    );
  };

  // Navigate to Medical Document Viewer screen
  const handleView = (recordId) => {
    router.push(`/medicalDocViewer?docId=${recordId}`);
  };

  const handleClear = () => {
    setSelectedFiles([]);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  // Get icon and color based on document kind
  const getKindIcon = (kind) => {
    const icons = {
      prescription: "medical",
      medical_history: "document-text",
      vaccines: "fitness",
      health_record: "heart",
      other: "document",
    };
    return icons[kind] || "document";
  };

  const getKindColor = (kind) => {
    const colors = {
      prescription: "#FF6B6B",
      medical_history: "#4ECDC4",
      vaccines: "#95E1D3",
      health_record: "#F38181",
      other: "#F4C430",
    };
    return colors[kind] || "#F4C430";
  };

  // Show loading screen if both pets and records are loading
  if (isPetsLoading && isRecordsLoading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#F4C430" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#F4C430"]}
            tintColor="#F4C430"
          />
        }
      >
        {/* Header with back button */}
        <View style={styles.headerContainer}>
          <TouchableOpacity style={styles.backButton} onPress={handleBackToDashboard}>
            <Ionicons name="chevron-back" size={24} color="#F4C430" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Health Record Upload</Text>
        </View>

        {/* User greeting */}
        <View style={styles.greetingContainer}>
          <View style={styles.greetingText}>
            <Text style={styles.helloText}>Hello,</Text>
            <Text style={styles.nameText}>{userName}</Text>
          </View>
          <TouchableOpacity style={styles.profileButton}>
            {userAvatar ? (
              <Image
                source={{ uri: userAvatar }}
                style={styles.profileImage}
              />
            ) : (
              <Image
                source={require("../assets/images/profile-avatar.png")}
                style={styles.profileImage}
              />
            )}
          </TouchableOpacity>
        </View>

        {/* Pet Card - Dynamic */}
        {isPetsLoading ? (
          <View style={[styles.petCard, styles.loadingPetCard]}>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text style={styles.loadingPetText}>Loading pets...</Text>
          </View>
        ) : !hasPets ? (
          <View style={[styles.petCard, styles.noPetsCard]}>
            <Ionicons name="paw-outline" size={40} color="#FFFFFF" style={{ marginBottom: 10 }} />
            <Text style={styles.noPetsText}>No pets yet!</Text>
            <Text style={styles.noPetsSubtext}>Add a pet to track health records</Text>
          </View>
        ) : (
          <View style={styles.petCard}>
            {pets.length > 1 && (
              <TouchableOpacity
                style={[styles.navButton, { left: 10 }]}
                onPress={previousPet}
              >
                <Ionicons name="chevron-back" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            )}

            <View style={styles.petInfo}>
              <Image
                source={currentPet.image}
                style={styles.petAvatar}
              />
              <View style={styles.petDetails}>
                <Text style={styles.petName}>{currentPet.name}</Text>
                <Text style={styles.petType}>{currentPet.type}</Text>
              </View>
            </View>

            {pets.length > 1 && (
              <TouchableOpacity
                style={[styles.navButton, { right: 10 }]}
                onPress={nextPet}
              >
                <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            )}

            {/* Pet Indicator Dots */}
            {pets.length > 1 && (
              <View style={styles.petIndicatorContainer}>
                {pets.map((_, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.petIndicatorDot,
                      index === currentPetIndex && styles.petIndicatorDotActive
                    ]}
                    onPress={() => selectPet(index)}
                  />
                ))}
              </View>
            )}
          </View>
        )}

        {/* Health Records Section */}
        <View style={styles.healthRecordsSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {currentPet ? `${currentPet.name}'s Health Records` : "Health Records"}
            </Text>
            <TouchableOpacity onPress={fetchMedicalDocuments} style={styles.refreshButton}>
              <Ionicons name="refresh" size={20} color="#4CAF50" />
            </TouchableOpacity>
          </View>

          {isRecordsLoading ? (
            <View style={styles.emptyState}>
              <ActivityIndicator size="small" color="#F4C430" />
              <Text style={styles.loadingText}>Loading records...</Text>
            </View>
          ) : existingRecords.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="document-outline" size={50} color="#A8B2C8" />
              <Text style={styles.emptyStateText}>No health records yet</Text>
            </View>
          ) : (
            existingRecords.map((record) => (
              <View key={record.id} style={styles.recordItem}>
                <View style={styles.recordInfo}>
                  <View style={[styles.fileIcon, { backgroundColor: getKindColor(record.kind) + '20' }]}>
                    <Ionicons name={getKindIcon(record.kind)} size={20} color={getKindColor(record.kind)} />
                  </View>
                  <View style={styles.recordTextContainer}>
                    <Text style={styles.recordName}>{record.name}</Text>
                    {record.kind && (
                      <Text style={styles.recordKind}>
                        {record.kind.replace(/_/g, ' ').toUpperCase()}
                      </Text>
                    )}
                    {record.size && (
                      <Text style={styles.recordSize}>{formatFileSize(record.size)}</Text>
                    )}
                  </View>
                </View>
                <View style={styles.recordActions}>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleView(record.id)}
                  >
                    <Ionicons name="eye-outline" size={20} color="#2196F3" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => handleDelete(record.id)}
                  >
                    <Ionicons name="trash-outline" size={20} color="#FF5722" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}

          {/* Selected Files for Upload */}
          {selectedFiles.map((file) => (
            <View key={file.id} style={styles.selectedFileItem}>
              <View style={styles.recordInfo}>
                <View style={styles.fileIcon}>
                  <Ionicons name="document-attach" size={20} color="#2196F3" />
                </View>
                <View style={styles.recordTextContainer}>
                  <Text style={styles.selectedFileName}>{file.name}</Text>
                  <Text style={styles.recordSize}>{formatFileSize(file.size)}</Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeSelectedFile(file.id)}
              >
                <Ionicons name="close-circle" size={24} color="#FF5722" />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* File Upload Section */}
        <TouchableOpacity style={styles.uploadArea} onPress={selectFile}>
          <View style={styles.uploadIcon}>
            <Ionicons name="cloud-upload-outline" size={40} color="#4CAF50" />
          </View>
          <Text style={styles.uploadText}>Select file</Text>
          <Text style={styles.uploadSubtext}>PDF or Image files (Max 10MB)</Text>
        </TouchableOpacity>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.uploadButton, (isUploading || selectedFiles.length === 0) && styles.disabledButton]}
            onPress={handleUpload}
            disabled={isUploading || selectedFiles.length === 0}
          >
            {isUploading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Ionicons name="cloud-upload" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.uploadButtonText}>
                  Upload {selectedFiles.length > 0 ? `(${selectedFiles.length})` : ''}
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.clearButton, selectedFiles.length === 0 && styles.disabledButton]}
            onPress={handleClear}
            disabled={selectedFiles.length === 0}
          >
            <Text style={[
              styles.clearButtonText,
              selectedFiles.length === 0 && styles.disabledText
            ]}>
              Clear
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: "#666",
  },
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 100,
  },
  headerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  backButton: {
    marginRight: 15,
    padding: 5,
  },
  headerTitle: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#e0b431ff",
    flex: 1,
  },
  greetingContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 25,
  },
  greetingText: {
    flex: 1,
  },
  helloText: {
    fontSize: 16,
    color: "#A8B2C8",
    marginBottom: 4,
  },
  nameText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
  },
  profileButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    overflow: "hidden",
  },
  profileImage: {
    width: "100%",
    height: "100%",
    backgroundColor: "#4A90E2",
  },
  petCard: {
    backgroundColor: "#F4C430",
    borderRadius: 20,
    padding: 20,
    marginBottom: 30,
    position: "relative",
    minHeight: 120,
  },
  loadingPetCard: {
    justifyContent: "center",
    alignItems: "center",
  },
  loadingPetText: {
    marginTop: 10,
    color: "#FFFFFF",
    fontSize: 14,
  },
  noPetsCard: {
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 30,
  },
  noPetsText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 5,
  },
  noPetsSubtext: {
    fontSize: 14,
    color: "#FFFFFF",
    opacity: 0.9,
  },
  navButton: {
    position: "absolute",
    top: 20,
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
  },
  petInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  petAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#FFFFFF",
    marginRight: 15,
  },
  petDetails: {
    alignItems: "center",
  },
  petName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  petType: {
    fontSize: 14,
    color: "#FFFFFF",
    opacity: 0.9,
  },
  petIndicatorContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 15,
  },
  petIndicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
    opacity: 0.5,
    marginHorizontal: 4,
  },
  petIndicatorDotActive: {
    opacity: 1,
  },
  healthRecordsSection: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 20,
    marginBottom: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  refreshButton: {
    padding: 5,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  emptyStateText: {
    marginTop: 10,
    fontSize: 14,
    color: "#A8B2C8",
  },
  recordItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  selectedFileItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    backgroundColor: "#E3F2FD",
    borderRadius: 8,
    paddingHorizontal: 12,
    marginVertical: 4,
  },
  recordInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  fileIcon: {
    width: 40,
    height: 40,
    backgroundColor: "#FFF8E1",
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  recordTextContainer: {
    flex: 1,
  },
  recordName: {
    fontSize: 14,
    color: "#333",
    marginBottom: 2,
    fontWeight: "500",
  },
  recordKind: {
    fontSize: 11,
    color: "#666",
    marginBottom: 2,
    fontWeight: "600",
  },
  selectedFileName: {
    fontSize: 14,
    color: "#1976D2",
    fontWeight: "500",
    marginBottom: 2,
  },
  recordSize: {
    fontSize: 12,
    color: "#A8B2C8",
  },
  recordActions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    padding: 5,
  },
  removeButton: {
    padding: 5,
  },
  uploadArea: {
    backgroundColor: "#E8F5E8",
    borderRadius: 15,
    padding: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 25,
    borderWidth: 2,
    borderColor: "#4CAF50",
    borderStyle: "dashed",
  },
  uploadIcon: {
    marginBottom: 15,
  },
  uploadText: {
    fontSize: 16,
    color: "#4CAF50",
    fontWeight: "500",
    marginBottom: 5,
  },
  uploadSubtext: {
    fontSize: 12,
    color: "#A8B2C8",
  },
  actionButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 15,
  },
  uploadButton: {
    backgroundColor: "#4CAF50",
    flex: 1,
    height: 50,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: "center",
    alignItems: "center",
  },
  clearButton: {
    backgroundColor: "#A8B2C8",
    flex: 1,
    height: 50,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  disabledButton: {
    backgroundColor: "#E0E0E0",
    opacity: 0.6,
  },
  uploadButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  clearButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  disabledText: {
    color: "#FFFFFF",
    opacity: 0.6,
  },
});