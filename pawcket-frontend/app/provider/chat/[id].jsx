// app/provider/chat/[id].jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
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
import api from '../../../services/api';
import storage from '../../../utils/storage';

export default function ProviderChatScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const flatListRef = useRef(null);

  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [conversationTitle, setConversationTitle] = useState('Chat');
  const [currentProviderId, setCurrentProviderId] = useState(null);

  useEffect(() => {
    loadMessages();
    const interval = setInterval(loadMessages, 3000);
    return () => clearInterval(interval);
  }, [id]);

  const loadMessages = async () => {
    try {
      const token = await storage.getProviderToken();
      
      // Decode provider ID from token
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => 
        '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2)
      ).join(''));
      const decoded = JSON.parse(jsonPayload);
      setCurrentProviderId(decoded.id);

      const response = await fetch(`${api.baseURL}/messages/${id}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();

      // Get conversation details
      const convResponse = await fetch(`${api.baseURL}/messages`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const convData = await convResponse.json();
      const conv = convData.results?.find(c => c._id === id);
      
      if (conv) {
        const otherParticipant = conv.participants?.find(p => String(p._id) !== decoded.id);
        setConversationTitle(otherParticipant?.profile?.fullName || otherParticipant?.email || 'Chat');
      }

      setMessages(data.results || []);
      setLoading(false);
    } catch (error) {
      console.error('Load messages error:', error);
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

      await fetch(`${api.baseURL}/messages/${id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ text: messageText })
      });

      loadMessages();
    } catch (error) {
      console.error('Send error:', error);
      setInputText(messageText);
    } finally {
      setSending(false);
    }
  };

  const renderMessage = ({ item }) => {
  const isMe = String(item.from?._id) === String(currentProviderId);
  
  // Use same avatar logic as messagesScreen.jsx
  const getAvatarSource = () => {
    if (item.from?.profile?.avatarUrl) {
      return { uri: item.from.profile.avatarUrl };
    }
    const seed = item.from?.email || item.from?.username || 'user';
    return { uri: `https://api.dicebear.com/7.x/avataaars/png?seed=${seed}` };
  };
  
  return (
    <View style={[styles.messageBubble, isMe ? styles.myMessage : styles.theirMessage]}>
      {!isMe && (
        <Image
          source={getAvatarSource()}
          style={styles.messageAvatar}
        />
      )}
      <View style={[styles.messageContent, isMe ? styles.myMessageContent : styles.theirMessageContent]}>
        <Text style={[styles.messageText, isMe ? styles.myMessageText : styles.theirMessageText]}>
          {item.text}
        </Text>
        <Text style={styles.messageTime}>
          {new Date(item.createdAt).toLocaleTimeString('en-US', { 
            hour: 'numeric', 
            minute: '2-digit' 
          })}
        </Text>
      </View>
    </View>
  );
};

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#F4C430" />
      </View>
    );
  }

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
          {conversationTitle}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
        inverted={false}
      />

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Type a message..."
          placeholderTextColor="#999"
          value={inputText}
          onChangeText={setInputText}
          multiline
          maxLength={1000}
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
  messagesList: { padding: 16, paddingBottom: 8 },
  messageBubble: { flexDirection: 'row', marginBottom: 12, alignItems: 'flex-end' },
  myMessage: { justifyContent: 'flex-end' },
  theirMessage: { justifyContent: 'flex-start' },
  messageAvatar: { width: 32, height: 32, borderRadius: 16, marginRight: 8 },
  messageContent: { maxWidth: '75%', padding: 12, borderRadius: 16 },
  myMessageContent: { backgroundColor: '#F4C430' },
  theirMessageContent: { backgroundColor: '#FFF' },
  messageText: { fontSize: 16, marginBottom: 4 },
  myMessageText: { color: '#FFF' },
  theirMessageText: { color: '#333' },
  messageTime: { fontSize: 11, color: '#999', alignSelf: 'flex-end' },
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