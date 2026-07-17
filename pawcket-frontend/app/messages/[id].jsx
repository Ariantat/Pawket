// app/messages/[id].jsx
import React, { useEffect, useState, useRef } from 'react';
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
import { useMessaging } from '../../contexts/MessagingContext';
import { useAuth } from '../../contexts/AuthContext';

export default function ChatScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { 
    activeConversation, 
    setActiveConversation, 
    messages, 
    loadMessages, 
    sendMessage, 
    markAsRead,
    conversations 
  } = useMessaging();
  
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const flatListRef = useRef(null);

  useEffect(() => {
    if (id) {
      const conversation = conversations.find(c => c._id === id);
      setActiveConversation(conversation);
      loadMessages(id);
      markAsRead(id);
    }
    return () => setActiveConversation(null);
  }, [id, conversations]);

  const handleSend = async () => {
    if (!inputText.trim() || sending) return;

    const messageText = inputText.trim();
    setInputText('');
    
    try {
      setSending(true);
      await sendMessage(id, messageText);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error) {
      console.error('Failed to send message:', error);
      setInputText(messageText);
    } finally {
      setSending(false);
    }
  };

  const getHeaderTitle = () => {
    if (activeConversation?.meta?.title) return activeConversation.meta.title;
    
    const otherParticipant = activeConversation?.participants?.find(p => 
      String(p._id) !== String(user?._id)
    );
    
    if (otherParticipant) {
      return otherParticipant.profile?.fullName || 
            otherParticipant.displayName || 
             otherParticipant.username || 
             otherParticipant.email || 
             'User';
    }
    return 'Chat';
  };

  const getAvatarSource = (fromUser) => {
    if (fromUser?.profile?.avatarUrl) {
      return { uri: fromUser.profile.avatarUrl };
    }
    const seed = fromUser?.email || fromUser?.username || 'user';
    return { uri: `https://api.dicebear.com/7.x/avataaars/png?seed=${seed}` };
  };

  const renderMessage = ({ item }) => {
    const isOwnMessage = String(item.from?._id || item.from) === String(user?._id);

    return (
      <View style={[styles.messageContainer, isOwnMessage ? styles.ownMessage : styles.otherMessage]}>
        {!isOwnMessage && (
          <Image
            source={getAvatarSource(item.from)}
            style={styles.messageAvatar}
          />
        )}
        
        <View style={[styles.messageBubble, isOwnMessage ? styles.ownBubble : styles.otherBubble]}>
          {!isOwnMessage && activeConversation?.participants?.length > 2 && (
            <Text style={styles.senderName}>
              {item.from?.profile?.fullName ||
                item.from?.displayName || 
                item.from?.username || item.from?.email || 'User'}
            </Text>
          )}
          <Text style={[styles.messageText, isOwnMessage ? styles.ownText : styles.otherText]}>
            {item.text}
          </Text>
          <Text style={[styles.messageTime, isOwnMessage ? styles.ownTime : styles.otherTime]}>
            {new Date(item.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  const conversationMessages = messages[id] || [];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color="#4ECDC4" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{getHeaderTitle()}</Text>
        <View style={styles.placeholder} />
      </View>

      {conversationMessages.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyCard}>
            <Ionicons name="chatbubble-outline" size={48} color="#FFD93D" />
            <Text style={styles.emptyStateText}>No messages yet</Text>
            <Text style={styles.emptyStateSubtext}>Send a message to start the conversation</Text>
          </View>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={conversationMessages}
          renderItem={renderMessage}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.messageList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
        />
      )}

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
  emptyStateText: { fontSize: 18, fontWeight: '600', color: '#333', marginTop: 12 },
  emptyStateSubtext: { fontSize: 14, color: '#666', marginTop: 4, textAlign: 'center' },
  messageList: { paddingVertical: 16, paddingHorizontal: 16 },
  messageContainer: { flexDirection: 'row', marginBottom: 12, maxWidth: '80%' },
  ownMessage: { alignSelf: 'flex-end' },
  otherMessage: { alignSelf: 'flex-start' },
  messageAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
    backgroundColor: '#F0F0F0',
  },
  messageBubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10, maxWidth: '100%' },
  ownBubble: { backgroundColor: '#FFD93D' },
  otherBubble: { backgroundColor: '#FFF' },
  senderName: { fontSize: 12, fontWeight: '600', color: '#666', marginBottom: 4 },
  messageText: { fontSize: 16, lineHeight: 20 },
  ownText: { color: '#333' },
  otherText: { color: '#333' },
  messageTime: { fontSize: 11, marginTop: 4 },
  ownTime: { color: '#999', textAlign: 'right' },
  otherTime: { color: '#999' },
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
    backgroundColor: '#4ECDC4',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: { backgroundColor: '#CCC' },
});