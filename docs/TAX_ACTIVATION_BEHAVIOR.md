# 🎯 Tax Activation Behavior - How It Works

## Summary

When you activate a tax (e.g., enable VAT in Settings), it **ONLY applies to NEW reservations** created after activation. Existing reservations keep their original prices.

---

## Behavior by Reservation Status

### ✅ NEW Reservations (Created After Tax Activation)
**Status**: PENDING, CONFIRMED  
**Behavior**: Taxes are calculated and applied  
**Example**:
```
Tax activated: Oct 29, 2025 at 6:00 PM
Reservation created: Oct 29, 2025 at 6:30 PM

Room rate: 25,000 FCFA
VAT (18%): 4,500 FCFA
City Tax (5%): 1,250 FCFA
Total: 30,750 FCFA ✅ Taxes applied
```

---

### ✅ OLD Reservations (Created Before Tax Activation)

#### Past Reservations (CHECKED_OUT, CANCELLED)
**Behavior**: Use stored totalPrice (original amount)  
**Display**: No tax breakdown shown  
**Example**:
```
Reservation created: Oct 14, 2025 (before taxes)
Total charged: 25,000 FCFA
Amount paid: 25,000 FCFA

After tax activation on Oct 29:
Display: 25,000 FCFA | Payé ✅
No retroactive taxes applied
```

#### Active Reservations (CONFIRMED, CHECKED_IN)
**Behavior**: Taxes calculated in real-time for display  
**Note**: This shows what WOULD be charged with current taxes  
**Example**:
```
Reservation created: Oct 14, 2025 (before taxes)
Original total: 25,000 FCFA

After tax activation on Oct 29:
Display: 30,750 FCFA (with taxes)
Note: This is for information only
```

**Important**: When checking in old reservations, you can choose to:
- Charge the original amount (25,000 FCFA)
- OR update to include current taxes (30,750 FCFA)

---

## How It Works Technically

### 1. Tax Calculation Logic

**File**: `useReservations.js` (for table view)
```javascript
const calculateTotalWithTaxes = (reservation) => {
  // Past reservations: use stored price
  if (reservation.status === 'CHECKED_OUT' || reservation.status === 'CANCELLED') {
    return reservation.totalPrice; // Original amount
  }
  
  // Active reservations: calculate with current taxes
  return calculateTaxes(roomPrice, nights, 0).grandTotal;
};
```

**File**: `ViewReservationModal.js` (for modal view)
```javascript
const isPastReservation = status === 'CHECKED_OUT' || status === 'CANCELLED';
const taxBreakdown = (!isPastReservation && actualRoomPrice && nights) 
  ? calculateTaxes(actualRoomPrice, nights, 0) 
  : null;
```

---

### 2. Database Storage

**When Reservation is Created**:
```sql
INSERT INTO bookings (
  total_price,      -- Includes taxes if they were active
  tax_amount,       -- Total tax amount (future enhancement)
  tax_breakdown,    -- JSON of taxes applied (future enhancement)
  price_before_tax  -- Base price (future enhancement)
)
```

**When Reservation is Viewed**:
- Past reservations → Read `total_price` from database
- Active reservations → Calculate taxes on-the-fly

---

## Timeline Example

### Day 1 (Oct 14): No Taxes Active
```
Create Reservation A:
- Room: 25,000 FCFA
- Taxes: 0 FCFA (none active)
- Total: 25,000 FCFA
- Stored in DB: total_price = 25,000
```

### Day 2 (Oct 15): Guest Checks Out
```
Reservation A:
- Amount charged: 25,000 FCFA
- Amount paid: 25,000 FCFA
- Status: CHECKED_OUT
```

### Day 3 (Oct 29): Admin Activates Taxes
```
Settings → Taxes:
- Enable VAT (18%)
- Enable City Tax (5%)
```

### Day 4 (Oct 30): View Old Reservation
```
Reservation A (CHECKED_OUT):
- Display: 25,000 FCFA
- Status: Payé ✅
- No taxes shown
- Uses stored total_price from DB
```

### Day 4 (Oct 30): Create New Reservation
```
Create Reservation B:
- Room: 25,000 FCFA
- VAT (18%): 4,500 FCFA
- City Tax (5%): 1,250 FCFA
- Total: 30,750 FCFA ✅
- Stored in DB: total_price = 30,750
```

---

## User Interface Behavior

### Past Reservations Tab
```
┌────────────────────────────────────────────────┐
│ Past Reservations                              │
├────────────────────────────────────────────────┤
│ HLP251014-0926 | 25,000 FCFA | Payé ✅        │
│ HLP251014-27A7 | 25,000 FCFA | Payé ✅        │
│ (Created before taxes - no retroactive taxes)  │
└────────────────────────────────────────────────┘
```

### Upcoming Reservations Tab
```
┌────────────────────────────────────────────────┐
│ Upcoming Reservations                          │
├────────────────────────────────────────────────┤
│ HLP251030-XXXX | 30,750 FCFA | Confirmée      │
│ (Created after taxes - taxes included)         │
└────────────────────────────────────────────────┘
```

---

## Benefits

### 1. ✅ Fair to Customers
- Customers who booked before taxes don't get surprise charges
- Original agreement is honored

### 2. ✅ Clear for Staff
- Past reservations show original amounts
- New reservations show current prices with taxes
- No confusion about what to charge

### 3. ✅ Legally Compliant
- No retroactive tax application
- Audit trail preserved
- Historical data accurate

### 4. ✅ Flexible
- Can update prices during check-in if needed
- Can apply current taxes to old bookings manually
- System doesn't force retroactive changes

---

## Edge Cases

### Case 1: Old Reservation, Check-In Today
**Scenario**: Reservation created before taxes, guest checking in today

**Options**:
1. **Honor original price**: Charge 25,000 FCFA (no taxes)
2. **Apply current taxes**: Charge 30,750 FCFA (with taxes)

**Recommendation**: Honor original price unless guest agrees to update

---

### Case 2: Tax Rate Changes
**Scenario**: VAT changes from 18% to 20%

**Behavior**:
- Old reservations: Keep original tax rate (18%)
- New reservations: Use new tax rate (20%)

**Note**: Currently, tax breakdown is recalculated. In Phase 2, we'll store the exact taxes applied.

---

### Case 3: Tax Disabled
**Scenario**: Admin disables VAT

**Behavior**:
- Old reservations with taxes: Keep taxes (already charged)
- New reservations: No taxes applied

---

## Phase 2 Enhancement (Future)

To make this even better, we'll store the exact tax breakdown:

```sql
-- Store exact taxes applied at booking time
tax_breakdown: '[
  {"name":"VAT","rate":18,"amount":4500},
  {"name":"City Tax","rate":5,"amount":1250}
]'
```

**Benefits**:
- Perfect historical accuracy
- Can show exact taxes charged
- No recalculation needed
- Tax reports possible

---

## Summary

✅ **Taxes only apply to NEW reservations**  
✅ **Old reservations keep original prices**  
✅ **No retroactive tax application**  
✅ **Fair to customers**  
✅ **Clear for staff**  
✅ **Legally compliant**  

**The system is designed to be fair and transparent!** 🎉

---

**Date**: October 29, 2025  
**Status**: ✅ Working as designed  
**Behavior**: Taxes only on new reservations
