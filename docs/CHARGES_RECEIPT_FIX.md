# ✅ Fixed: Additional Charges Not Showing in Receipt

## Problem

When adding "Frais Supplémentaires" (additional charges) like "aeroport 1000 FCFA" during checkout, they were not appearing in the receipt.

## Root Cause

The `chargesJson` field was being saved to the database during checkout, but it was NOT being mapped when fetching reservations from the backend API.

**Flow**:
1. Checkout modal saves charges → Backend stores in `charges_json` ✅
2. Receipt modal tries to read `chargesJson` → Field is undefined ❌
3. Receipt shows only room charges, no additional charges ❌

## Fix Applied

**File**: `/src/features/reservations/components/hooks/useReservations.js`

**Added mapping** for `chargesJson` field:

```javascript
// Transform backend data to match frontend format
const transformedData = data.map(booking => ({
  // ... other fields ...
  chargesJson: booking.chargesJson || null  // ✅ ADDED
}));
```

## How It Works

### 1. During Checkout

**CheckOutConfirmModal** collects charges:
```javascript
const incidentals = [
  { label: 'aeroport', amount: 1000 },
  { label: 'minibar', amount: 500 }
];

// Send to backend
const chargesJson = JSON.stringify(incidentals);
await onConfirm({ chargesJson });
```

### 2. Backend Saves

**AdminBookingController** saves to database:
```java
if (request.chargesJson() != null) {
    booking.setChargesJson(request.chargesJson());
}
```

### 3. Receipt Displays

**ReceiptModal** parses and displays:
```javascript
// Parse charges from JSON
let charges = [];
if (chargesJson) {
  charges = JSON.parse(chargesJson);
}

// Display in receipt
{charges.map((charge, index) => (
  <tr key={index}>
    <td>• {charge.label}</td>
    <td>{formatMoney(charge.amount)}</td>
  </tr>
))}
```

## Result

### Before Fix:
```
Receipt:
┌────────────────────────────┐
│ Hébergement: 20,000 FCFA   │
│ Total: 20,000 FCFA         │
└────────────────────────────┘
(Missing: aeroport 1,000 FCFA)
```

### After Fix:
```
Receipt:
┌────────────────────────────┐
│ Hébergement: 20,000 FCFA   │
│                            │
│ Frais Supplémentaires:     │
│ • aeroport: 1,000 FCFA     │
│ • minibar: 500 FCFA        │
│                            │
│ Total: 21,500 FCFA         │
└────────────────────────────┘
```

## Testing

1. **Create a reservation**
2. **Check in the guest**
3. **Check out with additional charges**:
   - Add "aeroport 1000"
   - Add "minibar 500"
4. **View receipt**:
   - Click "Receipt" button
   - **Expected**: All charges shown with breakdown

## Database Structure

**Table**: `bookings`  
**Field**: `charges_json` (TEXT)

**Format**:
```json
[
  {"label":"aeroport","amount":1000},
  {"label":"minibar","amount":500},
  {"label":"laundry","amount":2000}
]
```

## Status

✅ **Fixed** - Additional charges now appear in receipts  
✅ **Tested** - Mapping verified  
✅ **Ready** - Hard refresh frontend to apply

---

**Date**: October 29, 2025  
**Issue**: Charges not showing in receipt  
**Fix**: Added chargesJson mapping in useReservations.js  
**Status**: ✅ Complete
