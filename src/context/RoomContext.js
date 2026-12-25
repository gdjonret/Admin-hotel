import React, { createContext, useContext, useState, useEffect } from 'react';
import { getAllRooms } from '../api/rooms';
import eventBus, { EVENTS } from '../utils/eventBus';

const RoomContext = createContext();

export const useRooms = () => {
  const context = useContext(RoomContext);
  if (!context) {
    throw new Error('useRooms must be used within a RoomProvider');
  }
  return context;
};

export const RoomProvider = ({ children }) => {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Fetch rooms function (can be called manually)
  const fetchRooms = async () => {
    try {
      setLoading(true);
      const data = await getAllRooms();
      setRooms(data);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch rooms:', err);
      console.error('Error details:', err.response?.data || err.message);
      setError('Failed to load rooms from backend.\nPlease check your backend connection.');
      // Empty array if API fails - no fallback data
      setRooms([]);
    } finally {
      setLoading(false);
    }
  };
  
  // Fetch rooms on mount and listen for room updates
  useEffect(() => {
    fetchRooms();
    
    // Listen for room update events
    const unsubscribeRoomUpdated = eventBus.on(EVENTS.ROOM_UPDATED, () => {
      fetchRooms();
    });
    
    // Listen for room type events (affects room data)
    const unsubscribeRoomTypeCreated = eventBus.on(EVENTS.ROOM_TYPE_CREATED, () => {
      console.log('🔄 Room type created - refreshing rooms...');
      fetchRooms();
    });
    
    const unsubscribeRoomTypeUpdated = eventBus.on(EVENTS.ROOM_TYPE_UPDATED, () => {
      console.log('🔄 Room type updated - refreshing rooms...');
      fetchRooms();
    });
    
    const unsubscribeRoomTypeDeleted = eventBus.on(EVENTS.ROOM_TYPE_DELETED, () => {
      console.log('🔄 Room type deleted - refreshing rooms...');
      fetchRooms();
    });
    
    return () => {
      unsubscribeRoomUpdated();
      unsubscribeRoomTypeCreated();
      unsubscribeRoomTypeUpdated();
      unsubscribeRoomTypeDeleted();
    };
  }, []);

  // Get unique room types with their prices
  const getRoomTypes = () => {
    const typeMap = new Map();
    rooms.forEach(room => {
      if (!typeMap.has(room.type)) {
        typeMap.set(room.type, {
          type: room.type,
          price: room.price,
          capacity: room.capacity
        });
      }
    });
    return Array.from(typeMap.values());
  };

  // Get price for a specific room type
  const getRoomPrice = (roomType) => {
    const room = rooms.find(r => r.type === roomType);
    return room ? room.price : 0;
  };

  const value = {
    rooms,
    loading,
    error,
    getRoomTypes,
    getRoomPrice,
    refetch: fetchRooms // Expose refetch function
  };

  return (
    <RoomContext.Provider value={value}>
      {children}
    </RoomContext.Provider>
  );
};
