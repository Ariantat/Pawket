// contexts/MessagingContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { messageApi } from '../services/messageApi';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';

const MessagingContext = createContext();

export const useMessaging = () => {
  const context = useContext(MessagingContext);
  if (!context) {
    throw new Error('useMessaging must be used within MessagingProvider');
  }
  return context;
};

export const MessagingProvider = ({ children }) => {
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState({});
  const [loading, setLoading] = useState(false);
  const [unreadCounts, setUnreadCounts] = useState({});

  const { socket, connected } = useSocket();
  const { user } = useAuth();

  const loadConversations = useCallback(async () => {
    try {
      setLoading(true);
      const data = await messageApi.getConversations();
      setConversations(data.results || []);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMessages = useCallback(async (conversationId) => {
    try {
      const data = await messageApi.getMessages(conversationId);
      setMessages(prev => ({
        ...prev,
        [conversationId]: data.results || []
      }));

      if (socket?.connected) {
        socket.emit('conv:join', conversationId);
      }
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  }, [socket]);

  const sendMessage = useCallback(async (conversationId, text, recipientIds = null) => {
    try {
      const newMessage = await messageApi.sendMessage(conversationId, text, recipientIds);
      setMessages(prev => ({
        ...prev,
        [conversationId]: [...(prev[conversationId] || []), newMessage]
      }));
      return newMessage;
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }, []);

  const createConversation = useCallback(async (participantIds, groupName = null) => {
    try {
      const conversation = await messageApi.createConversation(participantIds, groupName);
      setConversations(prev => [conversation, ...prev]);
      return conversation;
    } catch (error) {
      console.error('Failed to create conversation:', error);
      throw error;
    }
  }, []);

  const markAsRead = useCallback((conversationId) => {
    setUnreadCounts(prev => ({
      ...prev,
      [conversationId]: 0
    }));
  }, []);

  useEffect(() => {
    if (!socket || !connected) return;

    const handleNewMessage = (message) => {
      const convId = message.conversation;

      setMessages(prev => ({
        ...prev,
        [convId]: [...(prev[convId] || []), message]
      }));

      setConversations(prev => {
        const updated = prev.map(conv =>
          conv._id === convId
            ? { ...conv, lastMessageAt: message.createdAt }
            : conv
        );
        return updated.sort((a, b) =>
          new Date(b.lastMessageAt) - new Date(a.lastMessageAt)
        );
      });

      if (activeConversation?._id !== convId) {
        setUnreadCounts(prev => ({
          ...prev,
          [convId]: (prev[convId] || 0) + 1
        }));
      }
    };

    socket.on('msg:new', handleNewMessage);
    return () => socket.off('msg:new', handleNewMessage);
  }, [socket, connected, activeConversation]);

  useEffect(() => {
    if (user) {
      loadConversations();
    }
  }, [user, loadConversations]);

  const value = {
    conversations,
    activeConversation,
    setActiveConversation,
    messages,
    loading,
    unreadCounts,
    loadConversations,
    loadMessages,
    sendMessage,
    createConversation,
    markAsRead,
    totalUnread: Object.values(unreadCounts).reduce((sum, count) => sum + count, 0)
  };

  return (
    <MessagingContext.Provider value={value}>
      {children}
    </MessagingContext.Provider>
  );
};