const express = require('express');
const cors = require('cors');
const app = express();
const port = process.env.PORT || 5001;

// Store connected clients for SSE
let clients = [];

// Enable CORS for all routes
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());

// Store data in memory
let roomTypes = [
  {
    id: 1,
    name: 'Standard Room',
    description: 'Comfortable room with basic amenities',
    basePrice: 100,
    capacity: 2,
    amenities: ['WiFi', 'TV', 'Air Conditioning'],
    images: []
  },
  {
    id: 2,
    name: 'Deluxe Room',
    description: 'Spacious room with premium amenities',
    basePrice: 150,
    capacity: 3,
    amenities: ['WiFi', 'TV', 'Air Conditioning', 'Mini Bar'],
    images: []
  }
];

let rooms = [
  { id: 1, roomNumber: '101', roomTypeId: 1, status: 'Available', floor: 1 },
  { id: 2, roomNumber: '102', roomTypeId: 1, status: 'Occupied', floor: 1 },
  { id: 3, roomNumber: '201', roomTypeId: 2, status: 'Available', floor: 2 },
  { id: 4, roomNumber: '202', roomTypeId: 2, status: 'Maintenance', floor: 2 }
];

let notifications = [
  {
    id: 1,
    type: 'Reservation',
    message: 'New booking received',
    read: false,
    createdAt: new Date(Date.now() - 1800000).toISOString()
  },
  {
    id: 2,
    type: 'Update',
    message: 'Booking updated',
    read: false,
    createdAt: new Date(Date.now() - 3600000).toISOString()
  }
];

let messages = [
  {
    id: 1,
    name: 'John Doe',
    email: 'john@example.com',
    subject: 'Inquiry about booking',
    message: 'I would like to book a room',
    read: false,
    createdAt: new Date(Date.now() - 7200000).toISOString()
  }
];

let bookings = [
  {
    id: 1,
    bookingReference: 'HLP260112-A1B2',
    guestName: 'John Smith',
    roomNumber: '101',
    roomType: 'Standard Room',
    checkIn: '2026-01-12',
    checkOut: '2026-01-15',
    status: 'Confirmed',
    paymentStatus: 'Paid',
    totalAmount: 450,
    pricePerNight: 150,
    adults: 2,
    kids: 0,
    email: 'john.smith@email.com',
    phone: '+1234567890',
    createdAt: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: 2,
    bookingReference: 'HLP260113-C3D4',
    guestName: 'Jane Doe',
    roomNumber: '102',
    roomType: 'Standard Room',
    checkIn: '2026-01-13',
    checkOut: '2026-01-16',
    status: 'Pending',
    paymentStatus: 'Pending',
    totalAmount: 300,
    pricePerNight: 100,
    adults: 1,
    kids: 0,
    email: 'jane.doe@email.com',
    phone: '+1234567891',
    createdAt: new Date(Date.now() - 7200000).toISOString()
  },
  {
    id: 3,
    bookingReference: 'HLP260111-E5F6',
    guestName: 'Michael Johnson',
    roomNumber: '201',
    roomType: 'Deluxe Room',
    checkIn: '2026-01-11',
    checkOut: '2026-01-14',
    status: 'CheckedIn',
    paymentStatus: 'Paid',
    totalAmount: 600,
    pricePerNight: 200,
    adults: 2,
    kids: 1,
    email: 'michael.j@email.com',
    phone: '+1234567892',
    checkInTime: '2:30 PM',
    createdAt: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 4,
    bookingReference: 'HLP260110-G7H8',
    guestName: 'Sarah Williams',
    roomNumber: '202',
    roomType: 'Deluxe Room',
    checkIn: '2026-01-10',
    checkOut: '2026-01-12',
    status: 'CheckedIn',
    paymentStatus: 'Paid',
    totalAmount: 450,
    pricePerNight: 150,
    adults: 2,
    kids: 0,
    email: 'sarah.w@email.com',
    phone: '+1234567893',
    checkInTime: '3:15 PM',
    createdAt: new Date(Date.now() - 172800000).toISOString()
  },
  {
    id: 5,
    bookingReference: 'HLP260108-I9J0',
    guestName: 'Robert Brown',
    roomNumber: '101',
    roomType: 'Standard Room',
    checkIn: '2026-01-08',
    checkOut: '2026-01-11',
    status: 'CheckedOut',
    paymentStatus: 'Paid',
    totalAmount: 300,
    pricePerNight: 100,
    adults: 1,
    kids: 0,
    email: 'robert.b@email.com',
    phone: '+1234567894',
    checkInTime: '2:00 PM',
    checkOutTime: '11:00 AM',
    createdAt: new Date(Date.now() - 345600000).toISOString()
  },
  {
    id: 6,
    bookingReference: 'HLP260115-K1L2',
    guestName: 'Emily Davis',
    roomNumber: '201',
    roomType: 'Deluxe Room',
    checkIn: '2026-01-15',
    checkOut: '2026-01-18',
    status: 'Confirmed',
    paymentStatus: 'Partial',
    totalAmount: 450,
    pricePerNight: 150,
    adults: 2,
    kids: 0,
    email: 'emily.d@email.com',
    phone: '+1234567895',
    createdAt: new Date(Date.now() - 10800000).toISOString()
  },
  {
    id: 7,
    bookingReference: 'HLP260116-M3N4',
    guestName: 'David Martinez',
    roomNumber: '102',
    roomType: 'Standard Room',
    checkIn: '2026-01-16',
    checkOut: '2026-01-20',
    status: 'Pending',
    paymentStatus: 'Pending',
    totalAmount: 400,
    pricePerNight: 100,
    adults: 2,
    kids: 0,
    email: 'david.m@email.com',
    phone: '+1234567896',
    createdAt: new Date(Date.now() - 14400000).toISOString()
  },
  {
    id: 8,
    bookingReference: 'HLP260120-O5P6',
    guestName: 'Lisa Anderson',
    roomNumber: '201',
    roomType: 'Deluxe Room',
    checkIn: '2026-01-20',
    checkOut: '2026-01-23',
    status: 'Confirmed',
    paymentStatus: 'Paid',
    totalAmount: 450,
    pricePerNight: 150,
    adults: 2,
    kids: 0,
    email: 'lisa.a@email.com',
    phone: '+1234567897',
    createdAt: new Date(Date.now() - 21600000).toISOString()
  },
  {
    id: 9,
    bookingReference: 'HLP260122-Q7R8',
    guestName: 'James Wilson',
    roomNumber: '202',
    roomType: 'Deluxe Room',
    checkIn: '2026-01-22',
    checkOut: '2026-01-25',
    status: 'Pending',
    paymentStatus: 'Pending',
    totalAmount: 450,
    pricePerNight: 150,
    adults: 1,
    kids: 1,
    email: 'james.w@email.com',
    phone: '+1234567898',
    createdAt: new Date(Date.now() - 28800000).toISOString()
  },
  {
    id: 10,
    bookingReference: 'HLP260125-S9T0',
    guestName: 'Maria Garcia',
    roomNumber: '101',
    roomType: 'Standard Room',
    checkIn: '2026-01-25',
    checkOut: '2026-01-28',
    status: 'Confirmed',
    paymentStatus: 'Paid',
    totalAmount: 300,
    pricePerNight: 100,
    adults: 1,
    kids: 0,
    email: 'maria.g@email.com',
    phone: '+1234567899',
    createdAt: new Date(Date.now() - 36000000).toISOString()
  }
];

// Admin API endpoints
app.get('/api/admin/contact-messages/unread-count', (req, res) => {
  const unreadCount = messages.filter(m => !m.read).length;
  res.json({ count: unreadCount });
});

app.get('/api/admin/rooms', (req, res) => {
  res.json(rooms);
});

app.get('/api/admin/room-types', (req, res) => {
  res.json(roomTypes);
});

app.get('/api/admin/notifications', (req, res) => {
  res.json(notifications);
});

app.get('/api/admin/dashboard/stats', (req, res) => {
  res.json({
    totalRooms: rooms.length,
    occupiedRooms: rooms.filter(r => r.status === 'Occupied').length,
    availableRooms: rooms.filter(r => r.status === 'Available').length,
    totalBookings: bookings.length,
    pendingBookings: bookings.filter(b => b.status === 'Pending').length,
    confirmedBookings: bookings.filter(b => b.status === 'Confirmed').length,
    revenue: bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0),
    occupancyRate: ((rooms.filter(r => r.status === 'Occupied').length / rooms.length) * 100).toFixed(1)
  });
});

app.get('/api/admin/dashboard/todays-arrivals', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const arrivals = bookings.filter(b => b.checkIn === today);
  res.json(arrivals);
});

app.get('/api/admin/dashboard/todays-departures', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const departures = bookings.filter(b => b.checkOut === today);
  res.json(departures);
});

app.get('/api/admin/dashboard/alerts', (req, res) => {
  res.json([
    {
      id: 1,
      type: 'warning',
      message: 'Room 202 requires maintenance',
      createdAt: new Date().toISOString()
    }
  ]);
});

app.get('/api/admin/dashboard/pending-bookings', (req, res) => {
  const pending = bookings.filter(b => b.status === 'Pending');
  res.json(pending);
});

app.get('/api/admin/dashboard/recent-activity', (req, res) => {
  const limit = parseInt(req.query.limit) || 10;
  const activities = bookings
    .map(b => ({
      id: b.id,
      type: 'booking',
      description: `Booking for ${b.guestName}`,
      timestamp: b.createdAt
    }))
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, limit);
  res.json(activities);
});

app.get('/api/admin/dashboard/daily-occupancy', (req, res) => {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekData = [];
  
  // Get current week starting from Monday
  const today = new Date();
  const currentDay = today.getDay();
  const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
  
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + mondayOffset + i);
    const dayIndex = date.getDay();
    
    // Simulate varying occupancy throughout the week
    const baseOccupancy = 1; // At least 1 room occupied
    const variableOccupancy = Math.floor(Math.random() * 2); // 0-1 additional rooms
    const occupied = Math.min(baseOccupancy + variableOccupancy, rooms.length);
    const available = rooms.length - occupied;
    const occupancyRate = Math.round((occupied / rooms.length) * 100);
    
    weekData.push({
      day: dayNames[dayIndex],
      date: date.toISOString().split('T')[0],
      totalRooms: rooms.length,
      occupiedRooms: occupied,
      availableRooms: available,
      maintenanceRooms: 0,
      occupancyRate: occupancyRate
    });
  }
  
  res.json(weekData);
});

app.get('/api/admin/dashboard/weekly-stats', (req, res) => {
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekData = [];
  
  // Get current week starting from Monday
  const today = new Date();
  const currentDay = today.getDay();
  const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
  
  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + mondayOffset + i);
    const dayIndex = date.getDay();
    
    weekData.push({
      week: dayNames[dayIndex],
      date: date.toISOString().split('T')[0],
      checkIn: Math.floor(Math.random() * 8) + 2,
      checkOut: Math.floor(Math.random() * 8) + 2
    });
  }
  res.json(weekData);
});

// GET all bookings (admin endpoint with proper field mapping)
app.get('/api/admin/bookings', (req, res) => {
  // Transform bookings to match backend API format
  const transformedBookings = bookings.map(booking => ({
    id: booking.id,
    bookingReference: booking.bookingReference || `HLP${Date.now()}`,
    status: booking.status.toUpperCase().replace(' ', '_'), // Convert to backend format
    checkInDate: booking.checkIn, // Map checkIn to checkInDate
    checkOutDate: booking.checkOut, // Map checkOut to checkOutDate
    checkInTime: booking.checkInTime || '',
    checkOutTime: booking.checkOutTime || '',
    adults: booking.adults || 2,
    kids: booking.kids || 0,
    roomType: booking.roomType || 'Standard Room',
    roomNumber: booking.roomNumber || '',
    roomId: booking.roomId || null,
    guestName: booking.guestName,
    guestEmail: booking.email,
    guestPhone: booking.phone,
    totalPrice: booking.totalAmount,
    pricePerNight: booking.pricePerNight || Math.floor(booking.totalAmount / 3),
    amountPaid: booking.paymentStatus === 'Paid' ? booking.totalAmount : 0,
    specialRequests: booking.specialRequests || '',
    address: booking.address || '',
    city: booking.city || '',
    zipCode: booking.zipCode || '',
    country: booking.country || 'Chad',
    source: booking.source || 'WEB',
    createdAt: booking.createdAt,
    confirmedAt: booking.confirmedAt || null,
    checkedInAt: booking.checkedInAt || null,
    checkedOutAt: booking.checkedOutAt || null,
    cancelledAt: booking.cancelledAt || null,
    chargesJson: booking.chargesJson || null
  }));

  // Return paginated response format
  res.json({
    content: transformedBookings,
    totalElements: transformedBookings.length,
    totalPages: 1,
    size: transformedBookings.length,
    number: 0
  });
});

// GET all bookings (public endpoint)
app.get('/api/bookings', (req, res) => {
  res.json(bookings);
});

// Helper function to generate a booking reference
function generateBookingReference() {
  const date = new Date();
  const year = date.getFullYear().toString().slice(2);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `HLP${year}${month}${day}-${random}`;
}

// POST new booking
app.post('/api/bookings', (req, res) => {
  const newBooking = {
    id: bookings.length > 0 ? Math.max(...bookings.map(b => b.id)) + 1 : 1,
    bookingReference: generateBookingReference(),
    ...req.body,
    createdAt: new Date().toISOString()
  };
  
  bookings.push(newBooking);
  
  // Send notification to all connected clients
  const notification = {
    id: Date.now(),
    type: 'Reservation',
    user: newBooking.guestName,
    date: new Date().toISOString(),
    bookingId: newBooking.id
  };
  
  sendNotificationToAll('BOOKING_CREATED', notification);
  
  res.status(201).json(newBooking);
});

// PUT update booking
app.put('/api/bookings/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = bookings.findIndex(b => b.id === id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Booking not found' });
  }
  
  const updatedBooking = {
    ...bookings[index],
    ...req.body
  };
  
  bookings[index] = updatedBooking;
  
  // Send notification to all connected clients
  const notification = {
    id: Date.now(),
    type: 'Update',
    user: updatedBooking.guestName,
    date: new Date().toISOString(),
    bookingId: updatedBooking.id
  };
  
  sendNotificationToAll('BOOKING_UPDATED', notification);
  
  res.json(updatedBooking);
});

// DELETE booking
app.delete('/api/bookings/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = bookings.findIndex(b => b.id === id);
  
  if (index === -1) {
    return res.status(404).json({ error: 'Booking not found' });
  }
  
  const deletedBooking = bookings[index];
  bookings.splice(index, 1);
  
  // Send notification to all connected clients
  const notification = {
    id: Date.now(),
    type: 'Cancellation',
    user: deletedBooking.guestName,
    date: new Date().toISOString(),
    bookingId: deletedBooking.id
  };
  
  sendNotificationToAll('BOOKING_CANCELLED', notification);
  
  res.json({ success: true });
});

// SSE endpoint for notifications
app.get('/api/notifications/stream', (req, res) => {
  // Set headers for SSE
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': req.headers.origin || '*',
    'Access-Control-Allow-Credentials': 'true'
  });
  
  // Send a heartbeat immediately
  res.write('event: heartbeat\ndata: {}\n\n');
  
  // Generate a client id
  const clientId = Date.now();
  
  // Add this client to our connected clients
  const newClient = {
    id: clientId,
    res
  };
  
  clients.push(newClient);
  
  // Remove client when they disconnect
  req.on('close', () => {
    clients = clients.filter(client => client.id !== clientId);
  });
});

// Helper function to send notifications to all connected clients
function sendNotificationToAll(eventType, data) {
  clients.forEach(client => {
    client.res.write(`event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`);
  });
}

// Start server
app.listen(port, () => {
  console.log(`Mock API server running at http://localhost:${port}`);
  console.log(`SSE notifications available at http://localhost:${port}/api/notifications/stream`);
});
