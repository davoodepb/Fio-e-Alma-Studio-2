import { useState, useEffect } from 'react';
import {
  db,
  chatMessagesCollection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  query,
  orderBy,
  where,
  Timestamp,
  onSnapshot
} from '@/integrations/firebase/firebase';

export interface ChatMessage {
  id: string;
  customerEmail: string;
  customerName: string;
  message: string;
  sender: 'customer' | 'admin';
  isRead: boolean;
  createdAt: string;
}

interface FirestoreChatMessage {
  customerEmail: string;
  customerName: string;
  message: string;
  sender: string;
  isRead: boolean;
  createdAt: Timestamp;
}

const mapFirestoreToMessage = (id: string, data: FirestoreChatMessage): ChatMessage => ({
  id,
  customerEmail: data.customerEmail,
  customerName: data.customerName,
  message: data.message,
  sender: data.sender as 'customer' | 'admin',
  isRead: data.isRead,
  createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
});

export const useChatMessages = (customerEmail?: string) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!customerEmail) {
      setLoading(false);
      return;
    }

    // Set up realtime listener
    const q = query(
      chatMessagesCollection,
      where('customerEmail', '==', customerEmail),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messagesList = snapshot.docs.map(doc =>
        mapFirestoreToMessage(doc.id, doc.data() as FirestoreChatMessage)
      );
      setMessages(messagesList);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching messages:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [customerEmail]);

  const sendMessage = async (text: string, customerName: string) => {
    if (!customerEmail) return;

    try {
      await addDoc(chatMessagesCollection, {
        customerEmail,
        customerName,
        message: text,
        sender: 'customer',
        isRead: false,
        createdAt: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  };

  const refetch = async () => {
    if (!customerEmail) return;

    setLoading(true);
    try {
      const q = query(
        chatMessagesCollection,
        where('customerEmail', '==', customerEmail),
        orderBy('createdAt', 'asc')
      );
      const snapshot = await getDocs(q);
      const messagesList = snapshot.docs.map(doc =>
        mapFirestoreToMessage(doc.id, doc.data() as FirestoreChatMessage)
      );
      setMessages(messagesList);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  return {
    messages,
    loading,
    sendMessage,
    refetch,
  };
};

export const useAllChats = () => {
  const [chats, setChats] = useState<Record<string, { name: string; messages: ChatMessage[]; unreadCount: number }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Set up realtime listener for all chat messages
    const q = query(chatMessagesCollection, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatMap: Record<string, { name: string; messages: ChatMessage[]; unreadCount: number }> = {};

      snapshot.docs.forEach(docSnap => {
        const data = docSnap.data() as FirestoreChatMessage;
        const mappedMsg = mapFirestoreToMessage(docSnap.id, data);

        if (!chatMap[data.customerEmail]) {
          chatMap[data.customerEmail] = {
            name: data.customerName,
            messages: [],
            unreadCount: 0,
          };
        }
        chatMap[data.customerEmail].messages.push(mappedMsg);
        if (!data.isRead && data.sender === 'customer') {
          chatMap[data.customerEmail].unreadCount++;
        }
      });

      setChats(chatMap);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching all chats:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const sendAdminReply = async (customerEmail: string, customerName: string, text: string) => {
    try {
      await addDoc(chatMessagesCollection, {
        customerEmail,
        customerName,
        message: text,
        sender: 'admin',
        isRead: false,
        createdAt: Timestamp.now(),
      });
    } catch (error) {
      console.error('Error sending admin reply:', error);
      throw error;
    }
  };

  const markAsRead = async (customerEmail: string) => {
    try {
      // Get all unread messages for this customer
      const q = query(
        chatMessagesCollection,
        where('customerEmail', '==', customerEmail),
        where('sender', '==', 'customer'),
        where('isRead', '==', false)
      );

      const snapshot = await getDocs(q);

      // Update each message
      const updatePromises = snapshot.docs.map(docSnap =>
        updateDoc(doc(db, 'chatMessages', docSnap.id), { isRead: true })
      );

      await Promise.all(updatePromises);
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const refetch = async () => {
    setLoading(true);
    try {
      const q = query(chatMessagesCollection, orderBy('createdAt', 'asc'));
      const snapshot = await getDocs(q);

      const chatMap: Record<string, { name: string; messages: ChatMessage[]; unreadCount: number }> = {};

      snapshot.docs.forEach(docSnap => {
        const data = docSnap.data() as FirestoreChatMessage;
        const mappedMsg = mapFirestoreToMessage(docSnap.id, data);

        if (!chatMap[data.customerEmail]) {
          chatMap[data.customerEmail] = {
            name: data.customerName,
            messages: [],
            unreadCount: 0,
          };
        }
        chatMap[data.customerEmail].messages.push(mappedMsg);
        if (!data.isRead && data.sender === 'customer') {
          chatMap[data.customerEmail].unreadCount++;
        }
      });

      setChats(chatMap);
    } catch (error) {
      console.error('Error fetching all chats:', error);
    } finally {
      setLoading(false);
    }
  };

  return {
    chats,
    loading,
    sendAdminReply,
    markAsRead,
    refetch,
  };
};
