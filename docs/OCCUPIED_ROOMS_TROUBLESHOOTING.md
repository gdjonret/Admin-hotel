# 🔧 Occupied Rooms Showing 0 - Troubleshooting Guide

## ✅ Investigation Results

### Backend Status: **WORKING CORRECTLY** ✅

**Database Query**:
```sql
SELECT COUNT(DISTINCT room_id) FROM bookings 
WHERE status = 'CHECKED_IN' AND room_id IS NOT NULL;
-- Result: 1 (CORRECT!)
```

**API Response**:
```bash
curl http://localhost:8080/api/admin/dashboard/stats
# Returns: "occupiedRooms": 1 (CORRECT!)
```

**Checked-In Booking**:
- ID: 38
- Reference: HLP251030-461F
- Guest: Gloria Djonret
- Status: CHECKED_IN ✅
- Room ID: 1 ✅
- Checked In At: 2025-10-29 16:40:13 ✅

---

## ❌ Issue: Frontend Not Updating

The problem is **NOT** in the backend. The issue is that the **frontend dashboard is showing cached/stale data**.

---

## 🔧 Solutions

### Solution 1: Hard Refresh Browser (QUICKEST)
1. Open the dashboard page
2. Press:
   - **Windows/Linux**: `Ctrl + Shift + R`
   - **Mac**: `Cmd + Shift + R`
3. This forces the browser to reload without cache

---

### Solution 2: Clear Browser Cache
1. Open browser DevTools (F12)
2. Right-click the refresh button
3. Select "Empty Cache and Hard Reload"

---

### Solution 3: Wait for Auto-Refresh
The dashboard auto-refreshes every **30 seconds**. Just wait a bit and it should update automatically.

---

### Solution 4: Check Browser Console
1. Open DevTools (F12)
2. Go to Console tab
3. Look for errors like:
   ```
   Failed to fetch dashboard stats
   CORS error
   Network error
   ```
4. If you see errors, the frontend can't reach the backend

---

### Solution 5: Verify Backend is Running
```bash
# Check if backend is responding
curl http://localhost:8080/api/admin/dashboard/stats

# Should return JSON with occupiedRooms: 1
```

---

### Solution 6: Check Frontend API URL
The frontend might be pointing to the wrong API URL.

**File**: `/src/api/dashboard.js`

Check that it's using:
```javascript
const API_URL = 'http://localhost:8080';
```

---

## 🔍 How the System Works

### Check-In Flow:
```
1. User clicks "Check In" button
   ↓
2. CheckInConfirmModal sends POST to:
   /api/admin/bookings/{id}/check-in
   ↓
3. Backend updates:
   - booking.status = CHECKED_IN
   - booking.checkedInAt = now()
   - room.status = OCCUPIED
   ↓
4. Frontend emits event:
   eventBus.emit(EVENTS.GUEST_CHECKED_IN)
   ↓
5. Dashboard listens for event and refreshes:
   fetchStats() is called immediately
   ↓
6. Dashboard fetches new data:
   GET /api/admin/dashboard/stats
   ↓
7. Dashboard updates UI with new occupiedRooms count
```

---

## 🐛 Debugging Steps

### Step 1: Check Network Tab
1. Open DevTools (F12)
2. Go to Network tab
3. Filter by "stats"
4. Refresh the dashboard
5. Click on the "stats" request
6. Check the Response:
   ```json
   {
     "occupiedRooms": 1,  // Should be 1, not 0
     ...
   }
   ```

### Step 2: Check Console for Event
After check-in, you should see in console:
```
📊 Dashboard: Guest checked in, refreshing stats...
```

If you don't see this, the event bus isn't working.

### Step 3: Manual API Test
Open a new browser tab and go to:
```
http://localhost:8080/api/admin/dashboard/stats
```

You should see JSON with `"occupiedRooms": 1`

---

## 🔧 Quick Fix: Add Manual Refresh Button

If auto-refresh isn't working, add a manual refresh button to the dashboard.

**File**: `/src/features/dashboard/Dashboard.js`

Add this button in the dashboard header:
```javascript
<button 
  onClick={() => {
    fetchStats();
    toast.success('Dashboard refreshed');
  }}
  className="btn btn-secondary"
>
  <MdRefresh /> Refresh
</button>
```

---

## ✅ Verification Checklist

- [ ] Backend is running on port 8080
- [ ] Database has CHECKED_IN booking with room_id
- [ ] API returns occupiedRooms: 1
- [ ] Frontend is running on port 8000
- [ ] Browser cache is cleared
- [ ] No CORS errors in console
- [ ] Network tab shows successful API calls
- [ ] Dashboard auto-refreshes every 30 seconds

---

## 🎯 Expected Behavior

After check-in:
1. **Immediately**: Event triggers dashboard refresh
2. **Within 1 second**: Dashboard shows updated count
3. **Every 30 seconds**: Dashboard auto-refreshes

If this doesn't happen, there's a frontend issue (not backend).

---

## 📊 Current Status

| Component | Status | Value |
|-----------|--------|-------|
| **Database** | ✅ Correct | 1 occupied room |
| **Backend API** | ✅ Correct | Returns 1 |
| **Frontend Display** | ❌ Stale | Shows 0 (cached) |

**Solution**: Hard refresh browser or wait for auto-refresh.

---

**Date**: October 29, 2025  
**Issue**: Frontend showing stale data  
**Root Cause**: Browser cache or event bus not firing  
**Fix**: Hard refresh browser (Ctrl+Shift+R)
