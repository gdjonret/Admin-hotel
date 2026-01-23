# Local Testing Guide

This guide explains how to test the Hotel Admin Platform locally without requiring the production backend.

## Overview

The project includes a mock API server that simulates all backend endpoints, allowing you to develop and test the frontend independently.

**Important:** You have a real Java backend running on port 8080. The mock server runs on port 5001 to avoid conflicts. Choose which backend to use based on your testing needs.

## Quick Start

### Option 1: Run Both Frontend and Mock Server Together (Recommended)

```bash
npm run dev:local
```

This command starts both the mock API server (on port 5001) and the React development server (on port 3000) simultaneously.

### Option 2: Run Separately

**Terminal 1 - Start the mock API server:**
```bash
npm run mock-server
```

**Terminal 2 - Start the frontend:**
```bash
npm start
```

## Configuration

### Environment Variables

Use `.env.local` for local development with the mock server:

**For Local Development (Mock Server on port 5001):**
```env
REACT_APP_API_URL=http://localhost:5001
REACT_APP_BACKEND_URL=http://localhost:5001
```

**For Real Backend (Java backend on port 8080):**
```env
REACT_APP_API_URL=http://localhost:8080
REACT_APP_BACKEND_URL=http://localhost:8080
```

**For Production:**
```env
REACT_APP_API_URL=https://api.hotel-leprocess.com
REACT_APP_BACKEND_URL=https://api.hotel-leprocess.com
```

**Note:** `.env.local` takes precedence over `.env` in Create React App, so you can keep production settings in `.env` and local settings in `.env.local`.

### Proxy Configuration

The `package.json` includes a proxy setting that forwards API requests from the React dev server to the backend:

```json
"proxy": "http://localhost:5001"
```

This means when your frontend makes a request to `/api/admin/rooms`, it will be proxied to `http://localhost:5001/api/admin/rooms`.

**To use the real Java backend instead:** Change the proxy to `"http://localhost:8080"` and update your environment variables accordingly.

## Mock API Server

The mock server (`scripts/mock-api-server.js`) provides the following endpoints:

### Admin Endpoints
- `GET /api/admin/contact-messages/unread-count` - Get unread message count
- `GET /api/admin/rooms` - Get all rooms
- `GET /api/admin/room-types` - Get all room types
- `GET /api/admin/notifications` - Get notifications
- `GET /api/admin/dashboard/stats` - Get dashboard statistics
- `GET /api/admin/dashboard/todays-arrivals` - Get today's arrivals
- `GET /api/admin/dashboard/todays-departures` - Get today's departures
- `GET /api/admin/dashboard/alerts` - Get system alerts
- `GET /api/admin/dashboard/pending-bookings` - Get pending bookings
- `GET /api/admin/dashboard/recent-activity?limit=10` - Get recent activity
- `GET /api/admin/dashboard/daily-occupancy` - Get daily occupancy data
- `GET /api/admin/dashboard/weekly-stats` - Get weekly statistics

### Booking Endpoints
- `GET /api/bookings` - Get all bookings
- `POST /api/bookings` - Create a new booking
- `PUT /api/bookings/:id` - Update a booking
- `DELETE /api/bookings/:id` - Delete a booking

### Real-time Notifications
- `GET /api/notifications/stream` - Server-Sent Events (SSE) endpoint for real-time notifications

## Mock Data

The mock server includes sample data for:
- **Room Types**: Standard Room, Deluxe Room
- **Rooms**: 4 rooms (101, 102, 201, 202) with various statuses
- **Bookings**: 2 sample bookings
- **Notifications**: 2 sample notifications
- **Messages**: 1 sample contact message

You can modify the mock data in `scripts/mock-api-server.js` to suit your testing needs.

## Troubleshooting

### Port Already in Use

If you see an error that port 5001 is already in use:

1. Find the process using the port:
   ```bash
   lsof -i :5001
   ```

2. Kill the process:
   ```bash
   kill -9 <PID>
   ```

3. Or change the mock server port by setting the PORT environment variable:
   ```bash
   PORT=5002 npm run mock-server
   ```

### 403 Forbidden Errors from Real Backend (Port 8080)

If you see 403 errors when trying to use the real Java backend on port 8080:
- The backend requires authentication/authorization
- You may need to configure security credentials
- **Solution:** Use the mock server instead (port 5001) which doesn't require authentication

### Mock Server Not Responding

If you see connection errors to the mock server:
- Ensure the mock server is running: `npm run mock-server`
- Check that `.env.local` points to `http://localhost:5001`
- Verify the `proxy` setting in `package.json` is `http://localhost:5001`
- Restart both the mock server and frontend if needed

### Favicon Errors

The project includes an SVG favicon (`public/favicon.svg`). If you see favicon-related errors:
- Clear your browser cache
- Hard refresh the page (Cmd+Shift+R on Mac, Ctrl+Shift+R on Windows)

### CORS Issues

The mock server is configured to accept requests from any origin. If you encounter CORS issues:
- Verify the mock server is running
- Check the CORS configuration in `scripts/mock-api-server.js`

## Testing Features

### Dashboard
- View statistics (total rooms, occupancy rate, revenue)
- Check today's arrivals and departures
- Monitor system alerts
- Review recent activity

### Rooms Management
- View all rooms and their statuses
- Filter by room type
- See room availability

### Bookings
- Create new bookings
- Update existing bookings
- Cancel bookings
- View booking history

### Notifications
- Real-time notifications via SSE
- Notification center with unread count

## Switching Between Backends

### Use Mock Server (Port 5001) - Recommended for Frontend Development

1. Ensure `.env.local` exists with:
   ```env
   REACT_APP_API_URL=http://localhost:5001
   REACT_APP_BACKEND_URL=http://localhost:5001
   ```
2. Run `npm run dev:local` or start the mock server separately with `npm run mock-server`

### Use Real Backend (Port 8080) - Requires Authentication

1. Update `.env.local` to:
   ```env
   REACT_APP_API_URL=http://localhost:8080
   REACT_APP_BACKEND_URL=http://localhost:8080
   ```
2. Change proxy in `package.json` to `"proxy": "http://localhost:8080"`
3. Ensure the Java backend is running
4. Configure authentication credentials as needed

### Use Production Backend

1. Update `.env` to:
   ```env
   REACT_APP_API_URL=https://api.hotel-leprocess.com
   REACT_APP_BACKEND_URL=https://api.hotel-leprocess.com
   ```
2. Run `npm start` (no local backend needed)

## Development Workflow

1. Start the mock server: `npm run mock-server`
2. In another terminal, start the frontend: `npm start`
3. Open `http://localhost:3000` in your browser
4. Make changes to the frontend code
5. The page will automatically reload
6. Test your changes against the mock API

## Adding New Mock Endpoints

To add new endpoints to the mock server:

1. Open `scripts/mock-api-server.js`
2. Add your endpoint handler:
   ```javascript
   app.get('/api/admin/your-endpoint', (req, res) => {
     res.json({ your: 'data' });
   });
   ```
3. Restart the mock server

## Notes

- The mock server stores data in memory, so all changes are lost when you restart it
- For persistent testing, consider using a local database or JSON file storage
- The mock server includes basic CRUD operations for bookings
- Real-time notifications are simulated using Server-Sent Events (SSE)
