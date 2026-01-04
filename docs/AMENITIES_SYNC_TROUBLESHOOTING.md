# Amenities Synchronization Troubleshooting Guide

## Problem: Admin and Public Website Show Different Amenities

### Root Causes

There are several potential reasons why the admin preview and public website show different data:

## 1. **Changes Not Saved to Database** ⚠️

### Symptom
- You edit amenities in the modal
- Admin preview updates immediately
- Public website still shows old data

### Cause
Modal edits update the **form state** but don't automatically save to the **database**.

### Solution
**After editing amenities in the modal, you MUST click "Save Room Type"!**

```
Edit Amenities in Modal
    ↓
Changes update formData.amenitiesJson (in memory)
    ↓
Preview updates (React state)
    ↓
⚠️ CLICK "SAVE ROOM TYPE" ⚠️
    ↓
POST/PUT to /api/admin/room-types
    ↓
Database updated
    ↓
Public website shows new data ✅
```

---

## 2. **Database Has No Amenities Data**

### Symptom
- Public website shows hardcoded fallback data
- Admin shows empty or default amenities

### Cause
The room type was created before the `amenitiesJson` field was added, or amenities were never set.

### Solution
1. Open room type in admin editor
2. Go to "Equipment & Amenities" section
3. Add equipment and amenities
4. **Click "Save Room Type"**
5. Refresh public website

---

## 3. **Browser Cache**

### Symptom
- You saved changes
- Admin shows new data
- Public website shows old data

### Cause
Browser cached the old page or API response.

### Solution
**Hard refresh the public website:**
- **Mac**: `Cmd + Shift + R`
- **Windows**: `Ctrl + Shift + R`
- Or open in incognito/private mode

---

## 4. **Public Website JavaScript Not Running**

### Symptom
- Public website modal shows hardcoded data
- Console shows JavaScript errors

### Cause
The dynamic population code isn't executing.

### Solution
1. Open browser DevTools (F12)
2. Check Console for errors
3. Verify `bookNow.js` is loaded
4. Check Network tab for failed requests

---

## 5. **Data Format Mismatch**

### Symptom
- Data exists in database
- Public website shows empty or errors

### Cause
`amenitiesJson` is not properly formatted JSON.

### Solution
Check database directly:
```sql
SELECT id, name, amenitiesJson FROM room_types;
```

Expected format:
```json
{
  "equipment": ["Air conditioning", "Television", "Work desk"],
  "amenities": ["Free Wi-Fi", "24-hour reception"]
}
```

---

## Step-by-Step Verification Process

### Step 1: Check Admin Form Data
1. Open room type in admin editor
2. Open browser console (F12)
3. Look for log: `"Updating amenities in form: {...}"`
4. Verify JSON structure is correct

### Step 2: Save to Database
1. Click **"Save Room Type"** button
2. Wait for success message: "✓ Room type updated successfully!"
3. Check console for any errors

### Step 3: Verify Database
Check the backend logs or database directly to confirm `amenitiesJson` was saved.

### Step 4: Check Public API Response
1. Open browser DevTools
2. Go to Network tab
3. Navigate to public website
4. Find request to `/api/public/room-types`
5. Check response includes `amenitiesJson`

Example response:
```json
{
  "id": 1,
  "name": "DELUXE SINGLE",
  "capacity": 2,
  "baseRate": 50000,
  "amenitiesJson": "{\"equipment\":[\"Air conditioning\",\"Television\",\"Work desk\"],\"amenities\":[\"Free Wi-Fi\",\"24-hour reception\"]}",
  "active": true,
  "images": "[\"url1\",\"url2\"]",
  "description": "...",
  "featuredImage": "url1"
}
```

### Step 5: Verify Modal Population
1. Open public website
2. Click "More details" on a room
3. Open browser console
4. Check for errors in JavaScript
5. Verify modal lists are populated

---

## Common Mistakes

### ❌ Editing in Modal Without Saving
```
Edit amenities → Preview updates → Close modal → ❌ Data lost
```

### ✅ Correct Workflow
```
Edit amenities → Preview updates → Save Room Type → ✅ Data persisted
```

### ❌ Expecting Instant Sync
The public website doesn't auto-refresh. You need to:
1. Save in admin
2. Refresh public website

### ✅ Correct Expectation
```
Admin: Edit → Save → Database updated
Public: Refresh page → Fetch from database → Show new data
```

---

## Debug Checklist

Use this checklist to diagnose the issue:

- [ ] **Step 1**: Edit amenities in modal - does preview update?
  - ✅ Yes → Modal editing works
  - ❌ No → Check BookNowPreview component

- [ ] **Step 2**: Click "Save Room Type" - see success message?
  - ✅ Yes → Data sent to backend
  - ❌ No → Check console for errors

- [ ] **Step 3**: Check browser console - any errors?
  - ✅ No errors → Continue
  - ❌ Has errors → Fix JavaScript errors first

- [ ] **Step 4**: Refresh public website - hard refresh (Cmd+Shift+R)
  - ✅ Done → Continue
  - ❌ Skipped → Do this now!

- [ ] **Step 5**: Open DevTools Network tab - check API response
  - ✅ Has amenitiesJson → Data in database
  - ❌ No amenitiesJson → Data not saved

- [ ] **Step 6**: Click "More details" - check modal content
  - ✅ Shows new data → Fixed! 🎉
  - ❌ Shows old data → Check JavaScript population

---

## Quick Fix Commands

### Clear Browser Cache (DevTools)
1. Open DevTools (F12)
2. Right-click refresh button
3. Select "Empty Cache and Hard Reload"

### Check Database (if you have access)
```sql
-- Check amenitiesJson field
SELECT id, name, amenitiesJson FROM room_types WHERE id = 1;

-- Update manually if needed
UPDATE room_types 
SET amenitiesJson = '{"equipment":["Air conditioning","Television"],"amenities":["Free Wi-Fi"]}'
WHERE id = 1;
```

### Test Public API Directly
```bash
# Get room type data
curl http://localhost:8080/api/public/room-types/1

# Should return amenitiesJson field
```

---

## Expected Behavior

### Admin Editor
1. Edit amenities in modal → Preview updates **immediately**
2. Click "Save Room Type" → Database updated
3. Success message appears

### Public Website
1. Page loads → Fetches from `/api/public/room-types`
2. Click "More details" → Modal opens
3. JavaScript populates lists from `data-equipment` and `data-amenities`
4. Shows **same data** as admin preview

---

## Still Not Working?

If you've tried everything above and it's still not working:

1. **Check backend logs** for errors during save
2. **Verify database schema** has `amenitiesJson` column
3. **Check AdminRoomTypeController** is saving the field
4. **Verify PublicRoomTypeController** is returning the field
5. **Test with a new room type** to rule out data corruption

---

## Success Indicators

✅ Admin preview shows: Air conditioning, Television, Work desk  
✅ Public website shows: Air conditioning, Television, Work desk  
✅ Both show **exact same items**  
✅ No hardcoded fallback items appear  
✅ Changes persist after page refresh  

**If all above are true → System is working correctly!** 🎉
