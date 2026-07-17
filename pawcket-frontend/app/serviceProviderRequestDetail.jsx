// app/serviceProviderRequestDetail.jsx - Read-only Service Request Details for Providers
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import ApiService from '../services/api';
import StorageService from '../utils/storage';

const SERVICE_TYPES = [
  { value: 'Dog Walking', icon: 'walk', color: '#4CAF50' },
  { value: 'Pet Sitting', icon: 'home', color: '#2196F3' },
  { value: 'Feeding', icon: 'restaurant', color: '#FF9800' },
  { value: 'Other', icon: 'ellipsis-horizontal', color: '#757575' },
];

export default function ServiceProviderRequestDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    loadRequestDetails();
  }, [id]);
// In serviceProviderRequestDetail.jsx
const loadRequestDetails = async () => {
  try {
    const token = await StorageService.getProviderToken(); // Should be getProviderToken!
    console.log('Provider token:', token ? 'exists' : 'missing');
    
    const data = await ApiService.getServiceRequestById(id, token);
    setRequest(data.item);
  } catch (error) {
    console.error('Failed to load request:', error);
    Alert.alert('Error', 'Failed to load request details');
  } finally {
    setLoading(false);
  }
};

//   const handleApply = async () => {
//     setApplying(true);
//     // Add your application logic here
//     setTimeout(() => {
//       Alert.alert('Success', 'Your interest has been submitted!');
//       setApplying(false);
//     }, 1000);
//   };

  const getServiceIcon = (serviceType) => {
    return SERVICE_TYPES.find((s) => s.value === serviceType) || SERVICE_TYPES[3];
  };

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#F4C430" />
        </View>
      </SafeAreaView>
    );
  }

  if (!request) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={64} color="#EF4444" />
          <Text style={styles.errorTitle}>Request Not Found</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const service = getServiceIcon(request.service_type);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBackButton}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Service Request</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Service Type Card */}
        <View style={styles.card}>
          <View style={styles.serviceHeader}>
            <View style={[styles.serviceIcon, { backgroundColor: service.color + '20' }]}>
              <Ionicons name={service.icon} size={32} color={service.color} />
            </View>
            <View style={styles.serviceInfo}>
              <Text style={styles.serviceType}>{request.service_type}</Text>
              <Text style={styles.ownerName}>
                By {request.owner?.profile?.fullName || 'Pet Owner'}
              </Text>
            </View>
            <View style={styles.budgetContainer}>
              <Text style={styles.budgetLabel}>Budget</Text>
              <Text style={styles.budgetAmount}>${request.budget}</Text>
            </View>
          </View>
        </View>

        {/* Schedule */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="calendar" size={20} color="#F4C430" />
            <Text style={styles.cardTitle}>Schedule</Text>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="time-outline" size={20} color="#6B7280" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Start Time</Text>
              <Text style={styles.infoValue}>{formatDateTime(request.start_time)}</Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Ionicons name="hourglass-outline" size={20} color="#6B7280" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Duration</Text>
              <Text style={styles.infoValue}>{request.duration_minutes} minutes</Text>
            </View>
          </View>
        </View>

        {/* Location */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="location" size={20} color="#F4C430" />
            <Text style={styles.cardTitle}>Location</Text>
          </View>
          <Text style={styles.locationText}>{request.location_text}</Text>
        </View>

        {/* Pets */}
        {request.pets && request.pets.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="paw" size={20} color="#F4C430" />
              <Text style={styles.cardTitle}>Pets</Text>
            </View>
            {request.pets.map((pet) => (
              <View key={pet._id} style={styles.petItem}>
                <View style={styles.petIconContainer}>
                  <Ionicons name="paw" size={16} color="#F4C430" />
                </View>
                <View style={styles.petInfo}>
                  <Text style={styles.petName}>{pet.name}</Text>
                  <Text style={styles.petBreed}>{pet.breed}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Description */}
        {request.description && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="document-text" size={20} color="#F4C430" />
              <Text style={styles.cardTitle}>Description</Text>
            </View>
            <Text style={styles.descriptionText}>{request.description}</Text>
          </View>
        )}

        {/* Apply Button */}
        {/* <TouchableOpacity
          style={[styles.applyButton, applying && styles.applyButtonDisabled]}
          onPress={handleApply}
          disabled={applying}
        >
          {applying ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={24} color="#fff" />
              <Text style={styles.applyButtonText}>Express Interest</Text>
            </>
          )}
        </TouchableOpacity> */}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginTop: 16,
    marginBottom: 24,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerBackButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  serviceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  serviceIcon: {
    width: 64,
    height: 64,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  serviceInfo: {
    flex: 1,
    marginLeft: 16,
  },
  serviceType: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  ownerName: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  budgetContainer: {
    alignItems: 'flex-end',
  },
  budgetLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  budgetAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#10B981',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 15,
    color: '#111827',
    fontWeight: '500',
  },
  locationText: {
    fontSize: 15,
    color: '#111827',
    lineHeight: 22,
  },
  petItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  petIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFBEB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  petInfo: {
    flex: 1,
  },
  petName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  petBreed: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  descriptionText: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 22,
  },
  applyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4C430',
    borderRadius: 12,
    padding: 16,
    gap: 8,
    marginTop: 8,
  },
  applyButtonDisabled: {
    opacity: 0.6,
  },
  applyButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
  },
  backButton: {
    backgroundColor: '#F4C430',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});