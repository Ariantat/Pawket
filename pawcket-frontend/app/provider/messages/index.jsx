// app/provider/messages.jsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import ApiService from '../../../services/api';
import storage from '../../../utils/storage';

export default function ProviderNewChatScreen() {
  const { userId, userName, userEmail, userAvatar } = useLocalSearchParams();
  const router = useRouter();
  
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [recipientData, setRecipientData] = useState(null);
  const [loading, setLoading] = useState(!!userId);

  useEffect(() => {
    if (userId) {
      loadRecipientData();
    }
  }, [userId]);

  const loadRecipientData = async () => {
    try {
      const token = await storage.getProviderToken();
      const data = await ApiService.getUserById(userId, token);
      setRecipientData({
        id: userId,
        name: data.profile?.fullName || data.username,
        email: data.email,
        avatar: data.profile?.avatarUrl
      });
    } catch (error) {
      console.error('Failed to load user:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!inputText.trim() || sending) return;

    const messageText = inputText.trim();
    setInputText('');
    
    try {
      setSending(true);
      const token = await storage.getProviderToken();
      
      // Create conversation
      const response = await fetch(`${ApiService.baseURL}/messages/groups`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ participantIds: [userId] }),
      });

      if (!response.ok) throw new Error('Failed to create conversation');
      
      const conversation = await response.json();
      
      // Send message
      await fetch(`${ApiService.baseURL}/messages/${conversation._id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ text: messageText }),
      });

      router.replace(`/provider/chat/${conversation._id}`);
    } catch (error) {
      console.error('Failed to send message:', error);
      setInputText(messageText);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#F4C430" />
      </View>
    );
  }

  const recipient = recipientData || {
    name: userName,
    email: userEmail,
    avatar: userAvatar
  };

  const avatarSource = recipient.avatar 
    ? { uri: recipient.avatar }
    : { uri: `https://api.dicebear.com/7.x/avataaars/png?seed=${recipient.email}` };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color="#F4C430" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {recipient.name || recipient.email || 'New Chat'}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.emptyState}>
        <View style={styles.emptyCard}>
          <Image source={avatarSource} style={styles.userAvatar} />
          <Text style={styles.emptyStateText}>Start the conversation</Text>
          <Text style={styles.emptyStateSubtext}>
            Send a message to {recipient.name || 'this user'}
          </Text>
        </View>
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor="#999"
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={1000}
          autoFocus
        />
        
        <TouchableOpacity
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!inputText.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Ionicons name="send" size={24} color="#FFF" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FFF',
  },
  backButton: { padding: 8 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#333', flex: 1, textAlign: 'center' },
  placeholder: { width: 44 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  emptyCard: {
    backgroundColor: '#FFF',
    padding: 32,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  userAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F0F0F0',
    marginBottom: 16,
  },
  emptyStateText: { fontSize: 18, fontWeight: '600', color: '#333', marginTop: 12 },
  emptyStateSubtext: { fontSize: 14, color: '#666', marginTop: 4, textAlign: 'center' },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  input: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
    maxHeight: 100,
    fontSize: 16,
    color: '#333',
  },
  sendButton: {
    backgroundColor: '#F4C430',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: { backgroundColor: '#CCC' },
});