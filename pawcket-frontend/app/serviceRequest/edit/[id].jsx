// app/serviceRequest/edit/[id].jsx - Edit Service Request
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import ApiService from '../../../services/api';
import StorageService from '../../../utils/storage';

const SERVICE_TYPES = [
  { value: 'Dog Walking', icon: 'walk', color: '#4CAF50' },
  { value: 'Pet Sitting', icon: 'home', color: '#2196F3' },
  { value: 'Feeding', icon: 'restaurant', color: '#FF9800' },
  { value: 'Other', icon: 'ellipsis-horizontal', color: '#757575' },
];

export default function EditServiceRequestScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [token, setToken] = useState(null);
  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form fields
  const [serviceType, setServiceType] = useState('');
  const [selectedPets, setSelectedPets] = useState([]);
  const [startDate, setStartDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [duration, setDuration] = useState('60');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');
  const [description, setDescription] = useState('');

  const loadInitialData = React.useCallback(async () => {
    try {
      const t = await StorageService.getToken();
      setToken(t);
      
      // Fetch user's pets
      const petsData = await ApiService.getPets(t);
      setPets(Array.isArray(petsData) ? petsData : []);
      
      // Fetch existing request data
      const requestData = await ApiService.getServiceRequestById(id, t);
      const request = requestData.item;
      
      // Check if request can be edited
      if (request.status !== 'open') {
        Alert.alert(
          'Cannot Edit',
          'Only open requests can be edited.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
        return;
      }
      
      // Populate form with existing data
      setServiceType(request.service_type);
      setSelectedPets(request.pets.map(p => p._id));
      setStartDate(new Date(request.start_time));
      setDuration(request.duration_minutes.toString());
      setLocation(request.location_text);
      setBudget(request.budget.toString());
      setDescription(request.description || '');
      
    } catch (error) {
      console.error('Failed to load data:', error);
      Alert.alert('Error', 'Failed to load request details');
      router.back();
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const togglePetSelection = (petId) => {
    if (selectedPets.includes(petId)) {
      setSelectedPets(selectedPets.filter((id) => id !== petId));
    } else {
      setSelectedPets([...selectedPets, petId]);
    }
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      const newDate = new Date(selectedDate);
      newDate.setHours(startDate.getHours());
      newDate.setMinutes(startDate.getMinutes());
      setStartDate(newDate);
    }
  };

  const handleTimeChange = (event, selectedTime) => {
    setShowTimePicker(false);
    if (selectedTime) {
      const newDate = new Date(startDate);
      newDate.setHours(selectedTime.getHours());
      newDate.setMinutes(selectedTime.getMinutes());
      
      const now = new Date();
      if (newDate <= now) {
        Alert.alert('Invalid Time', 'Please select a future time');
        return;
      }
      
      setStartDate(newDate);
    }
  };

  const validateForm = () => {
    if (!serviceType) {
      Alert.alert('Missing Information', 'Please select a service type');
      return false;
    }
    if (selectedPets.length === 0) {
      Alert.alert('Missing Information', 'Please select at least one pet');
      return false;
    }
    if (!location.trim()) {
      Alert.alert('Missing Information', 'Please enter a location');
      return false;
    }
    if (!budget || parseFloat(budget) <= 0) {
      Alert.alert('Invalid Budget', 'Please enter a valid budget amount');
      return false;
    }
    if (!duration || parseInt(duration) <= 0) {
      Alert.alert('Invalid Duration', 'Please enter a valid duration');
      return false;
    }
    
    const now = new Date();
    if (startDate <= now) {
      Alert.alert('Invalid Date', 'Start time must be in the future');
      return false;
    }
    
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      
      const requestData = {
        service_type: serviceType,
        pets: selectedPets,
        start_time: startDate.toISOString(),
        duration_minutes: parseInt(duration),
        location_text: location.trim(),
        budget: parseFloat(budget),
        description: description.trim() || undefined,
      };

      await ApiService.updateServiceRequest(id, requestData, token);
      
      Alert.alert(
        'Success',
        'Your service request has been updated!',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      console.error('Failed to update request:', error);
      Alert.alert('Error', error.message || 'Failed to update service request');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDateTime = (date) => {
    return date.toLocaleString('en-US', {
      month: 'short',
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

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Service Request</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Service Type Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Service Type *</Text>
          <View style={styles.serviceGrid}>
            {SERVICE_TYPES.map((service) => (
              <TouchableOpacity
                key={service.value}
                style={[
                  styles.serviceCard,
                  serviceType === service.value && styles.serviceCardActive,
                ]}
                onPress={() => setServiceType(service.value)}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.serviceIconContainer,
                    { backgroundColor: service.color + '20' },
                  ]}
                >
                  <Ionicons name={service.icon} size={24} color={service.color} />
                </View>
                <Text
                  style={[
                    styles.serviceText,
                    serviceType === service.value && styles.serviceTextActive,
                  ]}
                >
                  {service.value}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Pet Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Pets *</Text>
          {pets.length === 0 ? (
            <View style={styles.noPetsContainer}>
              <Ionicons name="paw-outline" size={48} color="#D1D5DB" />
              <Text style={styles.noPetsText}>No pets found</Text>
            </View>
          ) : (
            <View style={styles.petsGrid}>
              {pets.map((pet) => (
                <TouchableOpacity
                  key={pet._id}
                  style={[
                    styles.petCard,
                    selectedPets.includes(pet._id) && styles.petCardActive,
                  ]}
                  onPress={() => togglePetSelection(pet._id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.petCheckbox}>
                    {selectedPets.includes(pet._id) && (
                      <Ionicons name="checkmark" size={16} color="#fff" />
                    )}
                  </View>
                  <View style={styles.petAvatar}>
                    <Text style={styles.petAvatarEmoji}>
                      {pet.type === 'Cat' ? '🐱' : pet.type === 'Bird' ? '🐦' : '🐶'}
                    </Text>
                  </View>
                  <Text style={styles.petName}>{pet.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Date & Time */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Start Date & Time *</Text>
          <Text style={styles.sectionHelper}>Choose a future date and time for your service</Text>
          <View style={styles.dateTimeContainer}>
            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={() => setShowDatePicker(true)}
            >
              <Ionicons name="calendar-outline" size={20} color="#6B7280" />
              <Text style={styles.dateTimeText}>{formatDateTime(startDate)}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.timeButton}
              onPress={() => setShowTimePicker(true)}
            >
              <Ionicons name="time-outline" size={20} color="#F4C430" />
            </TouchableOpacity>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={startDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
              onChange={handleDateChange}
              minimumDate={new Date()}
              textColor="#111827"
            />
          )}

          {showTimePicker && (
            <DateTimePicker
              value={startDate}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleTimeChange}
              minimumDate={new Date()}
              textColor="#111827"
            />
          )}
        </View>

        {/* Duration */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Duration (minutes) *</Text>
          <TextInput
            style={styles.input}
            value={duration}
            onChangeText={setDuration}
            placeholder="e.g., 60"
            keyboardType="numeric"
            placeholderTextColor="#9CA3AF"
          />
        </View>

        {/* Location */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location *</Text>
          <TextInput
            style={styles.input}
            value={location}
            onChangeText={setLocation}
            placeholder="e.g., Central Park, New York"
            placeholderTextColor="#9CA3AF"
          />
        </View>

        {/* Budget */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Budget ($) *</Text>
          <TextInput
            style={styles.input}
            value={budget}
            onChangeText={setBudget}
            placeholder="e.g., 30"
            keyboardType="decimal-pad"
            placeholderTextColor="#9CA3AF"
          />
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description (Optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Add any additional details or requirements..."
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
          activeOpacity={0.7}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark-circle" size={24} color="#fff" />
              <Text style={styles.submitButtonText}>Update Request</Text>
            </>
          )}
        </TouchableOpacity>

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
  backButton: {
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  sectionHelper: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 12,
  },
  serviceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  serviceCard: {
    width: '47%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  serviceCardActive: {
    borderColor: '#F4C430',
    backgroundColor: '#FFFBEB',
  },
  serviceIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  serviceText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'center',
  },
  serviceTextActive: {
    color: '#111827',
  },
  petsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  petCard: {
    width: '47%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    position: 'relative',
    alignItems: 'center',
  },
  petCardActive: {
    borderColor: '#F4C430',
    backgroundColor: '#FFFBEB',
  },
  petCheckbox: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  petAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  petAvatarEmoji: {
    fontSize: 32,
  },
  petName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
  },
  noPetsContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
  },
  noPetsText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
  },
  dateTimeContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  dateTimeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 12,
  },
  dateTimeText: {
    fontSize: 15,
    color: '#111827',
    flex: 1,
  },
  timeButton: {
    width: 56,
    height: 56,
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F4C430',
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: '#111827',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  textArea: {
    height: 120,
    paddingTop: 16,
  },
  submitButton: {
    flexDirection: 'row',
    backgroundColor: '#F4C430',
    borderRadius: 12,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
  },
});
