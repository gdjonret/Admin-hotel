import React, { createContext, useCallback, useContext, useState } from 'react';
import useRefresh from '../hooks/useRefresh';

const API_URL = process.env.REACT_APP_API_URL || process.env.REACT_APP_BACKEND_URL || 'http://localhost:8080';

const MessagesContext = createContext({
  unreadCount: 0,
  refreshUnreadCount: () => {}
});

export const MessagesProvider = ({ children }) => {
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setUnreadCount(0);
        return;
      }

      const response = await fetch(`${API_URL}/api/admin/contact-messages/unread-count`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch unread count');
      }

      const data = await response.json();
      setUnreadCount(data.unread ?? 0);
    } catch (error) {
      console.error('Error fetching message counts:', error);
      setUnreadCount(0);
    }
  }, []);

  useRefresh(refreshUnreadCount, 60000);

  return (
    <MessagesContext.Provider value={{ unreadCount, refreshUnreadCount }}>
      {children}
    </MessagesContext.Provider>
  );
};

export const useMessagesContext = () => useContext(MessagesContext);
