// app/serviceRequest/[id].jsx - Service Request Details
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import ApiService from '../../services/api';
import { messageApi } from '../../services/messageApi';
import StorageService from '../../utils/storage';

const PLACEHOLDER_IMAGE = require('../../assets/images/profile-avatar.png');

const SERVICE_TYPES = [
  { value: 'Dog Walking', icon: 'walk', color: '#4CAF50' },
  { value: 'Pet Sitting', icon: 'home', color: '#2196F3' },
  { value: 'Feeding', icon: 'restaurant', color: '#FF9800' },
  { value: 'Other', icon: 'ellipsis-horizontal', color: '#757575' },
];

export default function ServiceRequestDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [token, setToken] = useState(null);
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [applicants, setApplicants] = useState([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [completing, setCompleting] = useState(false);

  const getAvatarSource = (applicant) => {
    if (applicant.profile?.avatarUrl) {
      return { uri: applicant.profile.avatarUrl };
    }
    if (applicant.email) {
      return { uri: `https://api.dicebear.com/7.x/avataaars/png?seed=${applicant.email}` };
    }
    return PLACEHOLDER_IMAGE;
  };

  const loadApplicants = async () => {
    try {
      setLoadingApplicants(true);
      const t = await StorageService.getToken();
      const data = await ApiService.getRequestApplicants(id, t);
      setApplicants(data.applicants || []);
    } catch (error) {
      console.error('Failed to load applicants:', error);
    } finally {
      setLoadingApplicants(false);
    }
  };

  const loadRequestDetails = React.useCallback(async () => {
    try {
      const t = await StorageService.getToken();
      setToken(t);

      const data = await ApiService.getServiceRequestById(id, t);
      setRequest(data.item);

      if (data.item.status === 'open') {
        await loadApplicants();
      } else {
        setApplicants([]);
      }
    } catch (error) {
      console.error('Failed to load request:', error);
      Alert.alert('Error', 'Failed to load request details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Load when screen is focused (initial mount + when coming back from feedback)
  useFocusEffect(
    React.useCallback(() => {
      loadRequestDetails();
    }, [loadRequestDetails])
  );

  const handleProviderPress = (providerId) => {
    router.push({
      pathname: '/userProviderView',
      params: { providerId }
    });
  };

  const handleEdit = () => {
    router.push(`/serviceRequest/edit/${id}`);
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Request',
      'Are you sure you want to cancel this service request?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: confirmCancel,
        },
      ]
    );
  };

  const confirmCancel = async () => {
    try {
      setCancelling(true);
      await ApiService.cancelServiceRequest(id, token);
      Alert.alert('Success', 'Request has been cancelled', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error('Failed to cancel request:', error);
      Alert.alert('Error', 'Failed to cancel request');
    } finally {
      setCancelling(false);
    }
  };

  const handleMessageApplicant = async (providerId) => {
    try {
      const conv = await messageApi.createConversation([providerId]);
      router.push(`/messages/${conv._id}`);
    } catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', error.message);
    }
  };

  const handleAssignProvider = async (providerId) => {
    try {
      await ApiService.assignProvider(id, providerId, token);
      Alert.alert('Success', 'Provider assigned');
      loadRequestDetails();
    } catch (error) {
      Alert.alert('Error', 'Failed to assign provider');
    }
  };

  const handleAcceptCompletion = async () => {
    if (!request?.assigned_provider) {
      Alert.alert(
        'No Provider Assigned',
        'You can only complete a service that has an assigned provider.'
      );
      return;
    }

    try {
      setCompleting(true);
      // Complete the request here
      await ApiService.acceptCompletion(id, token);

      const assigned = request.assigned_provider;
      const providerId =
        typeof assigned === 'string' ? assigned : assigned._id;
      const providerName =
        typeof assigned === 'string'
          ? 'Service Provider'
          : assigned.displayName || 'Service Provider';
      const providerAvatar =
        typeof assigned === 'string'
          ? ''
          : assigned.avatarUrl || '';
      router.push({
        pathname: '/feedback',
        params: {
          providerId,
          serviceRequestId: request._id,
          providerName,
          providerAvatar,
          mode: 'create',
        },
      });
    } catch (error) {
      console.error('Failed to complete service:', error);
      Alert.alert(
        'Error',
        error?.message || 'Failed to complete service'
      );
    } finally {
      setCompleting(false);
    }
  };

  const getServiceIcon = (serviceType) => {
    const service = SERVICE_TYPES.find((s) => s.value === serviceType);
    return service || SERVICE_TYPES[SERVICE_TYPES.length - 1];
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

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'open':
        return '#10B981';
      case 'in-progress':
        return '#F59E0B';
      case 'completed':
        return '#6B7280';
      case 'cancelled':
        return '#EF4444';
      default:
        return '#6B7280';
    }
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
          <TouchableOpacity style={styles.backButtonAlt} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const service = getServiceIcon(request.service_type);
  const canEdit = request.status === 'open';
  const canCancel = request.status === 'open' || request.status === 'in-progress';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBackButton}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Request Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Status Badge */}
        <View
          style={[
            styles.statusBanner,
            { backgroundColor: getStatusColor(request.status) + '20' },
          ]}
        >
          <View
            style={[styles.statusDot, { backgroundColor: getStatusColor(request.status) }]}
          />
          <Text style={[styles.statusText, { color: getStatusColor(request.status) }]}>
            {request.status.toUpperCase()}
          </Text>
        </View>

        {/* Completion Request - Owner View */}
        {request.completion_request?.status === 'pending' && (
          <View style={styles.completionCard}>
            <View style={styles.completionHeader}>
              <Ionicons name="checkmark-circle" size={24} color="#F59E0B" />
              <Text style={styles.completionTitle}>Service Completion Requested</Text>
            </View>
            <Text style={styles.completionText}>
              Provider has marked this service as complete
            </Text>
            <TouchableOpacity
              style={styles.acceptButton}
              onPress={handleAcceptCompletion}
              disabled={completing}
            >
              {completing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark-done" size={20} color="#fff" />
                  <Text style={styles.acceptButtonText}>Accept & Complete</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Service Type Card */}
        <View style={styles.card}>
          <View style={styles.serviceHeader}>
            <View style={[styles.serviceIcon, { backgroundColor: service.color + '20' }]}>
              <Ionicons name={service.icon} size={32} color={service.color} />
            </View>
            <View style={styles.serviceInfo}>
              <Text style={styles.serviceType}>{request.service_type}</Text>
              <Text style={styles.createdDate}>Created {formatDate(request.createdAt)}</Text>
            </View>
            <View style={styles.budgetContainer}>
              <Text style={styles.budgetLabel}>Budget</Text>
              <Text style={styles.budgetAmount}>${request.budget}</Text>
            </View>
          </View>
        </View>

        {/* Date & Time */}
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

        {/* Assigned Provider */}
        {request.assigned_provider?._id && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="person-circle" size={20} color="#F4C430" />
              <Text style={styles.cardTitle}>Assigned Provider</Text>
            </View>
            <View style={styles.providerItem}>
              <TouchableOpacity
                onPress={() => {
                  const providerId = typeof request.assigned_provider === 'string'
                    ? request.assigned_provider
                    : request.assigned_provider._id;
                  handleProviderPress(providerId);
                }}
                style={styles.providerTouchable}
              >
                <View style={styles.providerAvatar}>
                  <Image
                    source={
                      request.assigned_provider.avatarUrl
                        ? { uri: request.assigned_provider.avatarUrl }
                        : {
                            uri: `https://api.dicebear.com/7.x/avataaars/png?seed=${
                              request.assigned_provider.email || request.assigned_provider._id
                            }`,
                          }
                    }
                    style={styles.avatarImage}
                    defaultSource={PLACEHOLDER_IMAGE}
                  />
                </View>
                <View style={styles.providerInfo}>
                  <Text style={styles.providerName}>
                    {request.assigned_provider.displayName || 'Service Provider'}
                  </Text>
                  {request.assigned_provider.rating > 0 && (
                    <View style={styles.ratingContainer}>
                      <Ionicons name="star" size={14} color="#F59E0B" />
                      <Text style={styles.ratingText}>
                        {request.assigned_provider.rating.toFixed(1)} ({request.assigned_provider.rating_count || 0})
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.messageIconButton}
                onPress={() => {
                  const providerId = typeof request.assigned_provider === 'string'
                    ? request.assigned_provider
                    : request.assigned_provider._id;
                  handleMessageApplicant(providerId);
                }}
              >
                <Ionicons name="chatbubble" size={20} color="#4ECDC4" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Applicants */}
        {request.status === 'open' && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Ionicons name="people" size={20} color="#F4C430" />
              <Text style={styles.cardTitle}>
                Interested Providers ({applicants.length})
              </Text>
            </View>

            {loadingApplicants ? (
              <ActivityIndicator color="#F4C430" />
            ) : applicants.length === 0 ? (
              <Text style={styles.noApplicantsText}>
                No providers have expressed interest yet
              </Text>
            ) : (
              applicants.map((applicant) => (
                <View key={applicant._id} style={styles.applicantItem}>
                  <TouchableOpacity
                    onPress={() => handleProviderPress(applicant._id)}
                    style={styles.applicantAvatar}
                  >
                    <Image
                      source={getAvatarSource(applicant)}
                      style={styles.avatarImage}
                      defaultSource={PLACEHOLDER_IMAGE}
                    />
                  </TouchableOpacity>
                  <View style={styles.applicantInfo}>
                    <Text style={styles.applicantName}>
                      {applicant.profile?.fullName || 'Service Provider'}
                    </Text>
                    <Text style={styles.applicantDate}>
                      Applied {new Date(applicant.appliedAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.messageButton}
                    onPress={() => handleMessageApplicant(applicant._id)}
                  >
                    <Ionicons name="chatbubble-outline" size={16} color="#4ECDC4" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.assignButton}
                    onPress={() => handleAssignProvider(applicant._id)}
                  >
                    <Text style={styles.assignButtonText}>Assign</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          {canEdit && (
            <TouchableOpacity style={styles.editButton} onPress={handleEdit}>
              <Ionicons name="create-outline" size={20} color="#F4C430" />
              <Text style={styles.editButtonText}>Edit Request</Text>
            </TouchableOpacity>
          )}

          {canCancel && (
            <TouchableOpacity
              style={[styles.cancelButton, cancelling && styles.cancelButtonDisabled]}
              onPress={handleCancel}
              disabled={cancelling}
            >
              {cancelling ? (
                <ActivityIndicator color="#EF4444" />
              ) : (
                <>
                  <Ionicons name="close-circle-outline" size={20} color="#EF4444" />
                  <Text style={styles.cancelButtonText}>Cancel Request</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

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
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '700',
  },
  completionCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#F59E0B',
  },
  completionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  completionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#92400E',
  },
  completionText: {
    fontSize: 15,
    color: '#78350F',
    marginBottom: 16,
    lineHeight: 22,
  },
  acceptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  acceptButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  assignButton: {
    backgroundColor: '#F4C430',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  assignButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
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
  createdDate: {
    fontSize: 13,
    color: '#9CA3AF',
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
  actionsContainer: {
    marginTop: 8,
    gap: 12,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 2,
    borderColor: '#F4C430',
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  editButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F4C430',
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#EF4444',
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  cancelButtonDisabled: {
    opacity: 0.6,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#EF4444',
  },
  backButtonAlt: {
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
  noApplicantsText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingVertical: 16,
  },
  applicantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  applicantAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFBEB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 2,
    borderColor: '#F4C430',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  applicantInfo: {
    flex: 1,
  },
  applicantName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  applicantDate: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  providerItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  providerTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  providerAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFFBEB',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    borderWidth: 2,
    borderColor: '#F4C430',
    overflow: 'hidden',
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 17,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 13,
    color: '#6B7280',
  },
  messageButton: {
    padding: 8,
    marginLeft: 8,
  },
  messageIconButton: {
    padding: 12,
    backgroundColor: '#F0FDFA',
    borderRadius: 12,
    marginLeft: 8,
  },
});
