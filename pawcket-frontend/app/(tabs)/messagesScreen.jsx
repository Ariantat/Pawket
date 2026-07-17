// app/(tabs)/messagesScreen.jsx -> this is pet owner's view
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Modal,
  Alert,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMessaging } from '../../contexts/MessagingContext';
import { useSocket } from '../../contexts/SocketContext';
import { useAuth } from '../../contexts/AuthContext';
import { messageApi } from '../../services/messageApi';
import StorageService from '../../utils/storage';

export default function MessagesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { conversations, loading, unreadCounts, loadConversations } = useMessaging();
  const { isUserOnline } = useSocket();
  const [showNewChat, setShowNewChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  
  console.log('=== MESSAGES SCREEN DEBUG ===');
  console.log('Current user._id:', user?._id);
  console.log('User object:', user);
  useFocusEffect(
    useCallback(() => {
      loadConversations();
    }, [loadConversations])
  );

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.trim().length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      setSearching(true);
      const results = await messageApi.searchUsers(query);
      setSearchResults(results);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setSearching(false);
    }
  };
    
  const handleStartChat = async (selectedUser) => {
    setShowNewChat(false);
    setSearchQuery('');
    setSearchResults([]);
    router.push({
      pathname: '/messages/new',
      params: {
        userId: selectedUser._id,
        userName: selectedUser.name,
        userEmail: selectedUser.email,
        userAvatar: selectedUser.profile?.avatarUrl || ''
      }
    });
  };

  const handleDeleteConversation = (conversationId) => {
   Alert.alert(
     'Delete Conversation',
     'Are you sure ..... you want to delete this conversation?',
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
    } else if (diff < 604800000) {
      return date.toLocaleDateString('en-US', { weekday: 'short' });
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const getConversationTitle = (conversation) => {
    if (conversation.meta?.title) {
      return conversation.meta.title;
    }
    
    const otherParticipant = conversation.participants?.find(p => 
      String(p._id) !== String(user?._id)
    );
    
    if (otherParticipant) {
      return otherParticipant.profile?.fullName || 
             otherParticipant.displayName ||  
             otherParticipant.username || 
             otherParticipant.email || 
             'Chat';
    }
    
    return 'Chat';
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
    const isOnline = item.participants.some(p => isUserOnline(p._id));
    const title = getConversationTitle(item);

    return (
      <TouchableOpacity
        style={styles.conversationCard}
        onPress={() => router.push(`/messages/${item._id}`)}
        onLongPress={() => handleDeleteConversation(item._id)}
      >
        <View style={styles.avatarContainer}>
          <Image
            source={getAvatarSource(otherParticipant)}
            style={styles.avatar}
          />
          {isOnline && <View style={styles.onlineIndicator} />}
        </View>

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
  const renderSearchResult = ({ item }) => {
    const avatarSource = item.profile?.avatarUrl 
      ? { uri: item.profile.avatarUrl }
      : { uri: `https://api.dicebear.com/7.x/avataaars/png?seed=${item.email}` };

    return (
      <TouchableOpacity
        style={styles.searchResultItem}
        onPress={() => handleStartChat(item)}
      >
        <Image
          source={avatarSource}
          style={styles.searchAvatar}
        />
        <View style={styles.searchResultContent}>
          <Text style={styles.searchResultName}>{item.name}</Text>
          <Text style={styles.searchResultEmail}>{item.email}</Text>
        </View>
      </TouchableOpacity>
    );
  };
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
        <TouchableOpacity
          style={styles.newChatButton}
          onPress={() => setShowNewChat(true)}
        >
          <Ionicons name="add-circle" size={32} color="#4ECDC4" />
        </TouchableOpacity>
        
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#4ECDC4" style={styles.loader} />
      ) : conversations.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="chatbubbles-outline" size={64} color="#CCC" />
          <Text style={styles.emptyStateText}>No conversations yet</Text>
          <Text style={styles.emptyStateSubtext}>
            Start a new conversation to connect with others
          </Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          renderItem={renderConversationItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
        />
      )}

      <Modal
        visible={showNewChat}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowNewChat(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Message</Text>
              <TouchableOpacity onPress={() => setShowNewChat(false)}>
                <Ionicons name="close-circle" size={32} color="#666" />
              </TouchableOpacity>
            </View>

            <View style={styles.searchContainer}>
              <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search users..."
                placeholderTextColor="#999"
                value={searchQuery}
                onChangeText={handleSearch}
                autoFocus
              />
              {searching && <ActivityIndicator size="small" color="#4ECDC4" />}
            </View>

            <FlatList
              data={searchResults}
              renderItem={renderSearchResult}
              keyExtractor={(item) => item._id}
              contentContainerStyle={styles.searchResults}
              ListEmptyComponent={
                searchQuery.length >= 2 && !searching ? (
                  <Text style={styles.noResults}>No users found</Text>
                ) : null
              }
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#FFF',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
  },
  newChatButton: {
    padding: 4,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 8,
    textAlign: 'center',
  },
  list: {
    padding: 20,
  },
  conversationCard: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F0F0F0',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4ECDC4',
    borderWidth: 2,
    borderColor: '#FFF',
  },
  conversationContent: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  conversationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    flex: 1,
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
  },
  lastMessage: {
    fontSize: 14,
    color: '#666',
  },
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
  unreadText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    margin: 20,
    paddingHorizontal: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    color: '#333',
  },
  searchResults: {
    paddingHorizontal: 20,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  searchAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#F0F0F0',
  },
  searchResultContent: {
    marginLeft: 12,
    flex: 1,
  },
  searchResultName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  searchResultEmail: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  noResults: {
    textAlign: 'center',
    color: '#999',
    marginTop: 32,
    fontSize: 16,
  },
});