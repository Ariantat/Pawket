// pawcket-frontend/app/provider/messagesList.jsx
import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    Image,
    ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import api from '../../services/api';
import storage from '../../utils/storage';
import { messageApi } from '../../services/messageApi';

export default function ProviderMessagesListScreen() {
    const [conversations, setConversations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [currentProviderId, setCurrentProviderId] = useState(null);

    useEffect(() => {
        loadConversations();
    }, []);

    const loadConversations = async () => {
    try {
        const token = await storage.getProviderToken();
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => 
            '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
        ).join(''));
        const decoded = JSON.parse(jsonPayload);
        setCurrentProviderId(decoded.id);
        
        const data = await messageApi.getProviderConversations(token);
        setConversations(data.results || []);
    } catch (error) {
        console.error('Load conversations error:', error);
    } finally {
        setLoading(false);
    }
};

    const formatTimestamp = (timestamp) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diff = now - date;

        if (diff < 86400000) {
            return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
        }
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const renderConversation = ({ item }) => {
        const otherParticipant = item.participants?.find(p => 
            String(p._id) !== String(currentProviderId)
        );
        
        const avatarUrl = otherParticipant?.profile?.avatarUrl ||
            `https://api.dicebear.com/7.x/avataaars/png?seed=${otherParticipant?.email}`;

        return (
            <TouchableOpacity
                style={styles.conversationCard}
                onPress={() => router.push(`/provider/chat/${item._id}`)}
            >
                <Image source={{ uri: avatarUrl }} style={styles.avatar} />
                <View style={styles.conversationContent}>
                    <Text style={styles.name}>
                        {otherParticipant?.profile?.fullName || otherParticipant?.email || 'User'}
                    </Text>
                    <Text style={styles.lastMessage} numberOfLines={1}>
                        {item.lastMessage || 'Start conversation'}
                    </Text>
                </View>
                <Text style={styles.timestamp}>
                    {formatTimestamp(item.lastMessageAt)}
                </Text>
            </TouchableOpacity>
        );
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <ActivityIndicator size="large" color="#F4C430" />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Messages</Text>
                <View style={{ width: 24 }} />
            </View>

            {conversations.length === 0 ? (
                <View style={styles.emptyState}>
                    <Ionicons name="chatbubbles-outline" size={64} color="#CCC" />
                    <Text style={styles.emptyText}>No messages yet</Text>
                </View>
            ) : (
                <FlatList
                    data={conversations}
                    renderItem={renderConversation}
                    keyExtractor={(item) => item._id}
                    contentContainerStyle={styles.list}
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F5F5' },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        backgroundColor: '#FFF',
    },
    headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#333' },
    list: { padding: 20 },
    conversationCard: {
        flexDirection: 'row',
        backgroundColor: '#FFF',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        alignItems: 'center',
    },
    avatar: { width: 50, height: 50, borderRadius: 25, marginRight: 12 },
    conversationContent: { flex: 1 },
    name: { fontSize: 16, fontWeight: '600', color: '#333', marginBottom: 4 },
    lastMessage: { fontSize: 14, color: '#666' },
    timestamp: { fontSize: 12, color: '#999' },
    emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    emptyText: { fontSize: 16, color: '#999', marginTop: 16 },
});