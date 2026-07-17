import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMessaging } from '../../contexts/MessagingContext';
import { useAuth } from '../../contexts/AuthContext';
import { messageApi } from '../../services/messageApi';
import StorageService from '../../utils/storage';

export default function MessagesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { conversations, loading, unreadCounts, loadConversations } = useMessaging();
  
  console.log('=== MESSAGES SCREEN DEBUG ===');
  console.log('Current user._id:', user?._id);
  console.log('User object:', user);
  
  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [loadConversations])
  );

 const handleDeleteConversation = (conversationId) => {
  Alert.alert(
    'Delete Conversation',
    'Are you sure === you want to delete this conversation?',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            // Add debug logs here
            const userToken = await StorageService.getToken();
            const providerToken = await StorageService.getProviderToken();
            console.log('🔍 Tokens before delete:', {
              hasUser: !!userToken,
              hasProvider: !!providerToken,
              userPreview: userToken?.substring(0, 30),
              providerPreview: providerToken?.substring(0, 30)
            });

            await messageApi.deleteConversation(conversationId);
            loadConversations();
          } catch (error) {
            console.error('Delete error:', error);
            Alert.alert('Error', 'Failed to delete conversation');
          }
        },
      },
    ]
  );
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

  const getConversationTitle = (conversation) => {
    if (conversation.meta?.title) return conversation.meta.title;
    
    const otherParticipant = conversation.participants?.find(p => 
      String(p._id) !== String(user?._id)
    );
    
      return otherParticipant?.profile?.fullName || 
         otherParticipant.displayName || 
           otherParticipant?.username || 
           otherParticipant?.email || 
           'Chat';
  };

  const getOtherParticipant = (conversation) => {
    return conversation.participants?.find(p => 
      String(p._id) !== String(user?._id)
    );
  };

  const getAvatarSource = (participant) => {
    if (participant?.profile?.avatarUrl) {
      return { uri: participant.profile.avatarUrl };
    }
    const seed = participant?.email || participant?.username || 'user';
    return { uri: `https://api.dicebear.com/7.x/avataaars/png?seed=${seed}` };
  };

  const renderConversationItem = ({ item }) => {
    const unread = unreadCounts[item._id] || 0;
    const otherParticipant = getOtherParticipant(item);
    const title = getConversationTitle(item);

    return (
      <TouchableOpacity
        style={styles.conversationCard}
        onPress={() => router.push(`/messages/${item._id}`)}
        onLongPress={() => handleDeleteConversation(item._id)}
      >
        <Image
          source={getAvatarSource(otherParticipant)}
          style={styles.avatar}
        />

        <View style={styles.conversationContent}>
          <View style={styles.conversationHeader}>
            <Text style={styles.conversationTitle} numberOfLines={1}>
              {title}
            </Text>
            <Text style={styles.timestamp}>
              {formatTimestamp(item.lastMessageAt)}
            </Text>
          </View>
          
          <Text style={styles.lastMessage} numberOfLines={1}>
            {item.lastMessage || 'Start a conversation'}
          </Text>
        </View>

        {unread > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>{unread}</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={28} color="#4ECDC4" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Messages</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#4ECDC4" style={styles.loader} />
      ) : conversations.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="chatbubbles-outline" size={64} color="#CCC" />
          <Text style={styles.emptyStateText}>No conversations yet</Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          renderItem={renderConversationItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#FFF',
  },
  headerTitle: { fontSize: 28, fontWeight: 'bold', color: '#333', marginLeft: 16 },
  loader: { flex: 1 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyStateText: { fontSize: 18, fontWeight: '600', color: '#666', marginTop: 16 },
  list: { padding: 20 },
  conversationCard: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
    elevation: 2,
  },
  avatar: { width: 50, height: 50, borderRadius: 25, marginRight: 12, backgroundColor: '#F0F0F0' },
  conversationContent: { flex: 1 },
  conversationHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  conversationTitle: { fontSize: 16, fontWeight: '600', color: '#333', flex: 1 },
  timestamp: { fontSize: 12, color: '#999' },
  lastMessage: { fontSize: 14, color: '#666' },
  unreadBadge: {
    backgroundColor: '#FFD93D',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginLeft: 8,
  },
  unreadText: { color: '#FFF', fontSize: 12, fontWeight: 'bold' },
});