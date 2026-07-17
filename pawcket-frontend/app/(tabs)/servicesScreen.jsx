// app/(tabs)/servicesScreen.jsx - My Service Requests
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import ApiService from '../../services/api';
import StorageService from '../../utils/storage';

const SERVICE_TYPES = [
  { value: 'Dog Walking', icon: 'walk', color: '#4CAF50' },
  { value: 'Pet Sitting', icon: 'home', color: '#2196F3' },
  { value: 'Feeding', icon: 'restaurant', color: '#FF9800' },
  { value: 'Other', icon: 'ellipsis-horizontal', color: '#757575' },
];

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'in-progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function ServiceRequestsScreen() {
  const router = useRouter();
  const [token, setToken] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    loadToken();
  }, []);

  const loadToken = async () => {
    const t = await StorageService.getToken();
    setToken(t);
  };

  const fetchRequests = useCallback(async () => {
    if (!token) return;
    
    try {
      setLoading(true);
      const params = statusFilter !== 'all' ? { status: statusFilter } : {};
      console.log('Fetching my requests with params:', params);
      const data = await ApiService.getMyServiceRequests(token, params);
      console.log('My requests response:', data);
      setRequests(data.items || []);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter]);

  useEffect(() => {
    if (token) {
      fetchRequests();
    }
  }, [token, statusFilter, fetchRequests]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchRequests();
    setRefreshing(false);
  }, [fetchRequests]);

  const handleCreateRequest = () => {
    router.push('/serviceRequest/new');
  };

  const handleViewRequest = (requestId) => {
    router.push(`/serviceRequest/${requestId}`);
  };

  const getServiceIcon = (serviceType) => {
    const service = SERVICE_TYPES.find((s) => s.value === serviceType);
    return service || SERVICE_TYPES[SERVICE_TYPES.length - 1];
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = date - now;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) return `in ${diffDays} day${diffDays > 1 ? 's' : ''}`;
    if (diffHours > 0) return `in ${diffHours} hour${diffHours > 1 ? 's' : ''}`;
    if (diffMins > 0) return `in ${diffMins} min${diffMins > 1 ? 's' : ''}`;
    return 'Soon';
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const RequestCard = ({ request }) => {
    const service = getServiceIcon(request.service_type);

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => handleViewRequest(request._id)}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.iconBadge, { backgroundColor: service.color + '20' }]}>
            <Ionicons name={service.icon} size={24} color={service.color} />
          </View>
          <View style={styles.cardHeaderText}>
            <Text style={styles.serviceType}>{request.service_type}</Text>
            <Text style={styles.createdDate}>
              Created {new Date(request.createdAt).toLocaleDateString()}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <View
              style={[
                styles.statusBadgeInline,
                request.status === 'open' && styles.statusOpen,
                request.status === 'in-progress' && styles.statusInProgress,
                request.status === 'completed' && styles.statusCompleted,
                request.status === 'cancelled' && styles.statusCancelled,
              ]}
            >
              <Text style={styles.statusText}>{request.status}</Text>
            </View>
            <View style={styles.budgetBadge}>
              <Text style={styles.budgetText}>${request.budget}</Text>
            </View>
          </View>
        </View>

        {request.pets && request.pets.length > 0 && (
          <View style={styles.petsContainer}>
            <Ionicons name="paw" size={14} color="#666" />
            <Text style={styles.petsText}>
              {request.pets.map((p) => p.name).join(', ')}
            </Text>
          </View>
        )}

        {request.description && (
          <Text style={styles.description} numberOfLines={2}>
            {request.description}
          </Text>
        )}

        <View style={styles.cardFooter}>
          <View style={styles.footerItem}>
            <Ionicons name="time-outline" size={16} color="#666" />
            <Text style={styles.footerText}>
              {formatDate(request.start_time)} • {formatTime(request.start_time)}
            </Text>
          </View>
          <View style={styles.footerItem}>
            <Ionicons name="hourglass-outline" size={16} color="#666" />
            <Text style={styles.footerText}>{request.duration_minutes} min</Text>
          </View>
        </View>

        <View style={styles.locationContainer}>
          <Ionicons name="location-outline" size={14} color="#666" />
          <Text style={styles.locationText} numberOfLines={1}>
            {request.location_text}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>My Requests</Text>
          <Text style={styles.headerSubtitle}>Manage your service requests</Text>
        </View>
        <TouchableOpacity
          style={styles.createButton}
          onPress={handleCreateRequest}
          activeOpacity={0.7}
        >
          <Ionicons name="add-circle" size={32} color="#F4C430" />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterContainer}
        contentContainerStyle={styles.filterContent}
      >
        {STATUS_FILTERS.map((filter) => (
          <TouchableOpacity
            key={filter.value}
            style={[
              styles.filterChip,
              statusFilter === filter.value && styles.filterChipActive,
            ]}
            onPress={() => setStatusFilter(filter.value)}
          >
            <Text
              style={[
                styles.filterChipText,
                statusFilter === filter.value && styles.filterChipTextActive,
              ]}
            >
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#F4C430" />
        </View>
      ) : requests.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Ionicons name="document-text-outline" size={80} color="#E5E7EB" />
          </View>
          <Text style={styles.emptyTitle}>No Requests Yet</Text>
          <Text style={styles.emptyText}>
            {statusFilter === 'all'
              ? 'Create your first service request to find help with pet care'
              : `You don't have any ${statusFilter} requests`}
          </Text>
          <TouchableOpacity style={styles.emptyButton} onPress={handleCreateRequest}>
            <Ionicons name="add" size={20} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.emptyButtonText}>Create Request</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#F4C430" />
          }
        >
          {requests.map((request) => (
            <RequestCard key={request._id} request={request} />
          ))}
          <View style={{ height: 120 }} />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  createButton: {
    padding: 4,
  },
  filterContainer: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    maxHeight: 60,
  },
  filterContent: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterChipActive: {
    backgroundColor: '#F4C430',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  filterChipTextActive: {
    color: '#fff',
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
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardHeaderText: {
    flex: 1,
    marginLeft: 12,
  },
  headerRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  serviceType: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  createdDate: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  statusBadgeInline: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-end',
  },
  budgetBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  budgetText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  petsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  petsText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    fontSize: 13,
    color: '#6B7280',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  locationText: {
    fontSize: 13,
    color: '#6B7280',
    flex: 1,
  },
  statusOpen: {
    backgroundColor: '#10B981',
  },
  statusInProgress: {
    backgroundColor: '#F59E0B',
  },
  statusCompleted: {
    backgroundColor: '#6B7280',
  },
  statusCancelled: {
    backgroundColor: '#EF4444',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
    textTransform: 'uppercase',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIconContainer: {
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4C430',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  emptyButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
});
