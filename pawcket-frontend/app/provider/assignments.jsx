// app/provider/assignments.jsx
import React, { useState, useEffect } from 'react';
import {
    View,
    StyleSheet,
    Text,
    FlatList,
    TouchableOpacity,
    Alert,
    ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import ApiService from '../../services/api';
import StorageService from '../../utils/storage';

export default function MyAssignmentsScreen() {
    const [assignments, setAssignments] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadAssignments();
    }, []);

    const loadAssignments = async () => {
        try {
            const token = await StorageService.getProviderToken();
            const data = await ApiService.getMyAssignments(token);
            setAssignments(data.items || []);
        } catch (error) {
            console.error('Load assignments error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleRequestCompletion = async (requestId) => {
        try {
            const token = await StorageService.getProviderToken();
            await ApiService.requestCompletion(requestId, token);
            Alert.alert('Success', 'Completion requested');
            loadAssignments();
        } catch (error) {
            Alert.alert('Error', 'Failed to request completion');
        }
    };

    const handleMessageOwner = async (ownerId) => {
        try {
            const token = await StorageService.getProviderToken();
            const conv = await ApiService.createProviderConversation([ownerId], token);
            router.push(`/provider/chat/${conv._id}`);
        } catch (error) {
            Alert.alert('Error', 'Failed to start conversation');
        }
    };

    const formatDateTime = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    if (loading) {
        return <ActivityIndicator size="large" color="#F4C430" style={styles.loader} />;
    }

    return (
        <FlatList
            data={assignments}
            keyExtractor={(item) => item._id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
                <View style={styles.card}>
                    <Text style={styles.serviceType}>{item.service_type}</Text>
                    <Text style={styles.dateTime}>{formatDateTime(item.start_time)}</Text>
                    
                    <TouchableOpacity
                        style={styles.messageOwnerButton}
                        onPress={() => handleMessageOwner(item.owner._id)}
                    >
                        <Ionicons name="chatbubble-outline" size={20} color="#4ECDC4" />
                        <Text style={styles.messageOwnerText}>Message Owner</Text>
                    </TouchableOpacity>

                    {item.status === 'in-progress' && !item.completion_request && (
                        <TouchableOpacity
                            style={styles.completeButton}
                            onPress={() => handleRequestCompletion(item._id)}
                        >
                            <Text style={styles.completeButtonText}>Mark Complete</Text>
                        </TouchableOpacity>
                    )}
                    
                    {item.completion_request?.status === 'pending' && (
                        <Text style={styles.pendingText}>Waiting for owner approval</Text>
                    )}
                </View>
            )}
            ListEmptyComponent={
                <View style={styles.emptyState}>
                    <Text style={styles.emptyText}>No assignments yet</Text>
                </View>
            }
        />
    );
}

const styles = StyleSheet.create({
    list: { padding: 20 },
    loader: { flex: 1 },
    card: {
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
    serviceType: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 8 },
    dateTime: { fontSize: 14, color: '#666', marginBottom: 12 },
    messageOwnerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F0F9FF',
        paddingVertical: 10,
        borderRadius: 8,
        marginBottom: 8,
        gap: 8,
    },
    messageOwnerText: { fontSize: 14, fontWeight: '600', color: '#4ECDC4' },
    completeButton: {
        backgroundColor: '#10B981',
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: 'center',
    },
    completeButtonText: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
    pendingText: {
        fontSize: 13,
        color: '#F59E0B',
        textAlign: 'center',
        fontStyle: 'italic',
        marginTop: 8,
    },
    emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 },
    emptyText: { fontSize: 16, color: '#999' },
});