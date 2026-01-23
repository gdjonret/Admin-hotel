# Quick Start - Local Testing

## TL;DR

```bash
# Terminal 1 - Start mock API server
npm run mock-server

# Terminal 2 - Start frontend
npm start
```

Then open `http://localhost:3000` in your browser.

## What's Running

- **Mock API Server**: `http://localhost:5001` (provides fake data for testing)
- **Frontend Dev Server**: `http://localhost:3000` (your React app)
- **Real Backend** (if needed): `http://localhost:8080` (Java backend - requires auth)

## Current Setup

✅ Mock server configured on port **5001**  
✅ Frontend proxy points to **5001**  
✅ Environment variables in `.env.local` point to **5001**  
✅ Favicon created (no more 403 errors)  
✅ All admin API endpoints implemented  

## Files Changed

1. **`scripts/mock-api-server.js`** - Updated to port 5001, added all admin endpoints
2. **`package.json`** - Proxy set to 5001, added `mock-server` and `dev:local` scripts
3. **`.env.local`** - Created with local development settings
4. **`public/favicon.svg`** - Created to eliminate favicon errors
5. **`public/index.html`** - Added favicon reference

## Testing the Setup

The mock server provides data for:
- Dashboard stats and charts
- Room management
- Bookings (CRUD operations)
- Notifications
- Messages
- Real-time updates via SSE

## Switching Backends

### Use Mock Server (Current Setup)
No changes needed - already configured!

### Use Real Backend (Port 8080)
1. Edit `.env.local`:
   ```env
   REACT_APP_API_URL=http://localhost:8080
   REACT_APP_BACKEND_URL=http://localhost:8080
   ```
2. Edit `package.json` proxy: `"proxy": "http://localhost:8080"`
3. Restart frontend

**Note:** Real backend returns 403 errors (requires authentication setup)

## Troubleshooting

**Problem:** Still seeing 403 errors  
**Solution:** Ensure mock server is running and `.env.local` exists with port 5001

**Problem:** Port 5001 already in use  
**Solution:** `lsof -i :5001` then `kill -9 <PID>`

**Problem:** Changes not reflecting  
**Solution:** Restart both servers (Ctrl+C then restart)

## Next Steps

1. Test the dashboard at `http://localhost:3000`
2. Verify all API calls work (check browser console)
3. Modify mock data in `scripts/mock-api-server.js` as needed
4. Build your features against the mock API

For detailed documentation, see `LOCAL_TESTING.md`.
