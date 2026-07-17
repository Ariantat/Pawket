import React, { useState, useEffect, useCallback } from "react";
import {
    View, Text, ScrollView, StyleSheet, Image,
    TouchableOpacity, Alert, RefreshControl, ActivityIndicator
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import api from "../services/api";
import storage from "../utils/storage";

// NOTE: Using require() for assets is standard in React Native.
// Please ensure the path to this image is correct relative to this file.
const PLACEHOLDER_IMAGE = require("../assets/images/profile-avatar.png");

// This component shows the provider's profile data
export default function ServiceProviderProfile() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const getAvatarSource = (profile) => {
        if (profile?.avatarUrl) {
            return { uri: profile.avatarUrl };
        }
        if (profile?.email) {
            return { uri: `https://api.dicebear.com/7.x/avataaars/png?seed=${profile.email}` };
        }
        return PLACEHOLDER_IMAGE;
    };
    // Function to fetch the current provider's profile
    const fetchProfile = async () => {
        setLoading(true);
        try {
            const token = await storage.getProviderToken();
            if (!token) throw new Error("No auth token found");

            const res = await api.getProviderProfile(token); // res is the provider object
            setProfile(res); // <-- change from res.provider to res
        } catch (err) {
            console.error("Error fetching provider profile:", err);
            Alert.alert("Error", "Failed to load profile data.");
            setProfile(null);
        } finally {
            setLoading(false);
        }
    };


    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchProfile();
        setRefreshing(false);
    }, []);

    // Use useFocusEffect to refresh data whenever the screen is navigated back to
    useFocusEffect(
        useCallback(() => {
            fetchProfile();
        }, [])
    );

    const handleEditPress = () => {
        // Navigate to the edit screen
        router.push("/editProviderProfile");
    };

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
                {/* Custom Header (Fixed at top) */}
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
                        <Ionicons name="arrow-back" size={28} color="#333" />
                    </TouchableOpacity>
                    <Text style={styles.title}>My Profile</Text>
                    {/* Placeholder for the right side */}
                    <View style={styles.iconButton} />
                </View>
                <View style={[styles.profileCard, { alignItems: 'center', marginTop: 50 }]}>
                    <Text style={styles.noDataText}>Could not load profile data.</Text>
                    <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 10 }}>
                        <Text style={styles.backLink}>Go Back to Dashboard</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    // Determine color for verification status text
    const verificationColor = profile.isVerified ? '#4ECDC4' : '#FF6B6B';
    const isActiveColor = profile.isActive ? '#4ECDC4' : '#FF6B6B';
    // Helper for displaying stars
    const rating = profile.rating ?? 5;
    const ratingCount = profile.rating_count ?? 15;
    const ratingStars = '★'.repeat(Math.floor(profile.rating || 5)) + '☆'.repeat(5 - Math.floor(profile.rating || 5));

    return (
        <SafeAreaView style={styles.container}>
            {/* Custom Header (Fixed at top) */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
                    <Ionicons name="arrow-back" size={28} color="#333" />
                </TouchableOpacity>
                <Text style={styles.title}>My Profile</Text>
                {/* The EDIT button linking to the edit screen */}
                <TouchableOpacity onPress={handleEditPress} style={styles.editButton}>
                    <Text style={styles.editButtonText}>Edit</Text>
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.scrollContainer}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#F4C430']} />
                }
            >
                {/* Profile Info Card (Similar to userCard) */}
                <View style={styles.profileCard}>
                    <View style={styles.profileHeader}>
                        <View style={styles.avatarContainer}>
                            <Image
                                source={getAvatarSource(profile)}
                                style={styles.avatar}
                                defaultSource={PLACEHOLDER_IMAGE}
                                onError={() => console.log('Image load error')}
                            />
                        </View>
                        <View style={{ flex: 1, marginLeft: 15 }}>
                            <Text style={styles.label}>Service Provider:</Text>
                            <Text style={styles.displayName}>{profile.displayName}</Text>
                            <Text style={styles.typeText}>{profile.type?.toUpperCase()}</Text>
                        </View>
                    </View>

                    {/* Age and Rating Row */}
                    <View style={styles.infoRow}>
                        <Ionicons name="gift-outline" size={20} color="#FFD93D" />
                        <Text style={styles.infoText}>Age: {profile.age || 'N/A'}</Text>
                    </View>

                    <View style={styles.infoRow}>
                        <Ionicons name="star-outline" size={20} color="#FFD93D" />
                        <Text style={styles.infoText}>
                            {profile.rating?.toFixed(1) || '5.0'} <Text style={{ color: '#FFD93D' }}>{ratingStars}</Text> ({ratingCount} reviews)
                        </Text>
                    </View>

                    {/* Email Row (assuming email is available via profile or another context) */}
                    <View style={styles.infoRow}>
                        <Ionicons name="mail-outline" size={20} color="#FFD93D" />
                        <Text style={styles.infoText}>Email: {profile.email || 'Not available'}</Text>
                    </View>

                    {/* Availability Toggle */}
                    <View style={styles.infoRow}>
                        <Ionicons name="power-outline" size={20} color="#FFD93D" />

                        <Text style={styles.infoText}>
                            Availability:
                        </Text>

                        <TouchableOpacity
                            style={[
                                styles.toggleButton,
                                profile.isActive ? styles.activeToggle : styles.inactiveToggle
                            ]}
                            onPress={async () => {
                                try {
                                    const token = await storage.getProviderToken();
                                    const updated = await api.toggleProviderStatus(token); // new API

                                    setProfile((prev) => ({
                                        ...prev,
                                        isActive: updated.isActive,
                                    }));
                                } catch (err) {
                                    Alert.alert("Error", "Failed to update availability.");
                                    console.error(err);
                                }
                            }}
                        >
                            <Text style={styles.toggleLabel}>
                                {profile.isActive ? "Available" : "Unavailable"}
                            </Text>
                        </TouchableOpacity>

                    </View>
                </View>

                {/* Bio Card (Adapted from feedbackCard/userCard style) */}
                <View style={styles.bioCard}>
                    <Text style={styles.sectionTitle}>About Me</Text>
                    <Text style={styles.bioText}>
                        {profile.bio || 'This provider has not added a detailed biography yet. Use the Edit button above to add a bio!'}
                    </Text>
                </View>

                {/* Services Card (Adapted from feedbackCard/userCard style) */}
                <View style={styles.servicesCard}>
                    <Text style={styles.sectionTitle}>Services Provided</Text>
                    {profile.services && profile.services.length > 0 ? (
                        profile.services.map((service, index) => (
                            <View key={index} style={styles.serviceItem}>
                                <Ionicons name="checkmark-circle-outline" size={18} color="#4ECDC4" />
                                <Text style={styles.serviceText}>{service}</Text>
                            </View>
                        ))
                    ) : (
                        <Text style={styles.bioText}>No services have been listed. Please edit your profile to add them!</Text>
                    )}
                </View>
                {/* Feedback for Mahsheed */}
                <View style={{ marginTop: 20, alignItems: 'center' }}>
  <TouchableOpacity
    style={styles.FeedbackButton}
    onPress={() => router.push("/feedback/providerFeedback")}
  >
    <Text style={styles.FeedbackButtonText}>Feedback</Text>
  </TouchableOpacity>
</View>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F5F5' },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F5F5' },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 10,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#E9ECEF',
    },
    title: { fontSize: 20, fontWeight: 'bold', color: '#333' },
    iconButton: { padding: 10 },
    editButton: {
        paddingVertical: 8,
        paddingHorizontal: 15,
        borderRadius: 8,
        backgroundColor: '#F4C430', // Provider primary action color
    },
    editButtonText: { fontSize: 16, fontWeight: '600', color: '#FFF' },
    scrollContainer: { padding: 20 },

    // Card styles matching the user profile screen
    profileCard: {
        backgroundColor: '#FFF',
        padding: 20,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        marginBottom: 20,
    },
    profileHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    avatarContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#F4C430', // Use provider color for avatar border/background
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
        borderWidth: 3,
        borderColor: '#FFD93D',
    },
    avatar: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    label: {
        fontSize: 14,
        color: '#999',
        marginBottom: 4,
    },
    displayName: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
    },
    typeText: {
        fontSize: 15,
        color: '#666',
        fontWeight: '500',
        marginTop: 4,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },
    infoText: {
        marginLeft: 12,
        fontSize: 16,
        color: '#333',
    },

    // Bio and Services Card Styling
    bioCard: {
        backgroundColor: '#FFF',
        padding: 20,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        marginBottom: 20,
    },
    servicesCard: {
        backgroundColor: '#FFF',
        padding: 20,
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        paddingBottom: 5,
    },
    bioText: {
        fontSize: 14,
        color: '#666',
        lineHeight: 20,
    },
    serviceItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 5,
    },
    serviceText: {
        marginLeft: 10,
        fontSize: 15,
        color: '#333',
    },
    noDataText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        textAlign: 'center',
        marginBottom: 10,
    },
    backLink: {
        color: '#4ECDC4',
        fontSize: 16,
        textAlign: 'center',
    },

    FeedbackButton: {
        backgroundColor: '#4ECDC4', // user view accent color
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 10,
    },
    FeedbackButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },


    toggleButton: {
        marginLeft: 10,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 8,
    },

    activeToggle: {
        backgroundColor: '#4ECDC4',
    },

    inactiveToggle: {
        backgroundColor: '#FF6B6B',
    },

    toggleLabel: {
        color: '#FFF',
        fontWeight: 'bold',
    }

});