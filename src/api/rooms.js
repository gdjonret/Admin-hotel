import http from './http';

// Get all rooms
export const getAllRooms = async () => {
  try {
    const [roomsResponse, roomTypesResponse] = await Promise.all([
      http.get('/api/admin/rooms'),
      http.get('/api/admin/room-types')
    ]);
    
    const rooms = roomsResponse.data;
    const roomTypes = roomTypesResponse.data;
    
    // Transform backend data structure to match our frontend model
    return [...rooms].sort((a, b) => a.number.localeCompare(b.number, 'fr', { numeric: true })).map(room => {
      const roomType = roomTypes.find(rt => rt.id === room.roomTypeId);
      
      return {
        id: room.id,
        number: room.number,
        roomTypeId: room.roomTypeId,
        type: roomType?.name || 'Unknown',
        capacity: roomType?.capacity || 2,  // Get capacity from room type
        price: room.pricePerNight ?? roomType?.baseRate ?? 0,
        status: mapRoomStatus(room.status),
        amenities: getAmenitiesFromRoomType(roomType)
      };
    });
  } catch (error) {
    console.error('Error fetching room types:', error);
    throw error;
  }
};

// Helper function to map backend status to frontend status
const mapRoomStatus = (backendStatus) => {
  switch(backendStatus) {
    case 'AVAILABLE': return 'Available';
    case 'RESERVED': return 'Reserved';
    case 'OCCUPIED': return 'Occupied';
    case 'MAINTENANCE': return 'Maintenance';
    default: return 'Unknown';
  }
};

// Helper function to get amenities from room type
const getAmenitiesFromRoomType = (roomType) => {
  if (!roomType || !roomType.amenitiesJson) {
    return [];
  }
  
  try {
    // Parse amenities from JSON string
    const amenities = JSON.parse(roomType.amenitiesJson);
    return Array.isArray(amenities) ? amenities : [];
  } catch (error) {
    console.warn('Failed to parse amenities JSON:', error);
    return [];
  }
};

// room: { number, roomTypeId }. A refusal of the server is left to the page, which shows it.
export const createRoom = async (room) => (await http.post('/api/admin/rooms', room)).data;

export const updateRoom = async (id, room) => (await http.put(`/api/admin/rooms/${id}`, room)).data;

export const deleteRoom = (id) => http.delete(`/api/admin/rooms/${id}`);

/** Out of service, a room can no longer be booked. Its other statuses follow the bookings. */
export const setRoomInService = async (id, inService) =>
  (await http.post(`/api/admin/rooms/${id}/status`, null, { params: { status: inService ? 'AVAILABLE' : 'MAINTENANCE' } })).data;
