# Reservation System - Testing Guide

## 🎯 Testing All 16 Fixes Applied

This guide tests all the reservation logic fixes that were implemented.

---

## ✅ TEST 1: Guest Capacity Validation (Fix #6)

**What to Test**: System prevents booking when guests exceed room capacity

### Test Case 1.1: Exceed Capacity
1. Go to Reservations → Add Reservation
2. Select a room type (e.g., Standard Room with capacity 2)
3. Set Adults: 2, Kids: 2 (Total: 4 guests)
4. Try to submit

**Expected Result**: ❌ Error message: "Total guests (4) exceeds room capacity (2)"

### Test Case 1.2: Valid Capacity
1. Same room type
2. Set Adults: 1, Kids: 1 (Total: 2 guests)
3. Submit

**Expected Result**: ✅ Reservation created successfully

---

## ✅ TEST 2: Minimum/Maximum Stay Validation (Fix #8, #9)

**What to Test**: System enforces 1-90 night stay limits

### Test Case 2.1: Less Than 1 Night
1. Add Reservation
2. Check-in: 2025-11-01
3. Check-out: 2025-11-01 (same day)
4. Submit

**Expected Result**: ❌ Error: "Minimum stay is 1 night"

### Test Case 2.2: More Than 90 Nights
1. Check-in: 2025-11-01
2. Check-out: 2026-02-15 (106 nights)
3. Submit

**Expected Result**: ❌ Error: "Maximum stay is 90 nights"

### Test Case 2.3: Valid Stay (1-90 nights)
1. Check-in: 2025-11-01
2. Check-out: 2025-11-05 (4 nights)
3. Submit

**Expected Result**: ✅ Reservation created

---

## ✅ TEST 3: Email Validation (Fix #12)

**What to Test**: Improved email validation

### Test Case 3.1: Invalid Email
1. Add Reservation
2. Email: "test@com" (no domain)
3. Submit

**Expected Result**: ❌ Error: "Valid email required"

### Test Case 3.2: Valid Email
1. Email: "guest@example.com"
2. Submit

**Expected Result**: ✅ Accepted

---

## ✅ TEST 4: Phone Validation (Fix #13)

**What to Test**: International phone validation (10-15 digits)

### Test Case 4.1: Too Short
1. Phone: "+235 123" (6 digits)
2. Submit

**Expected Result**: ❌ Error: "Valid international phone number required"

### Test Case 4.2: Too Long
1. Phone: "+235 1234567890123456" (19 digits)
2. Submit

**Expected Result**: ❌ Error: "Valid international phone number required"

### Test Case 4.3: Valid Phone
1. Phone: "+235 12 34 56 78" (10 digits)
2. Submit

**Expected Result**: ✅ Accepted

---

## ✅ TEST 5: Tax Calculation for NO_SHOW (Fix #4)

**What to Test**: NO_SHOW reservations don't recalculate taxes

### Test Case 5.1: View NO_SHOW Reservation
1. Find a reservation with status NO_SHOW
2. Click to view details
3. Check total price

**Expected Result**: ✅ Shows stored price (no tax recalculation)

### Test Case 5.2: View Active Reservation
1. Find CONFIRMED reservation
2. View details
3. Check if taxes are calculated

**Expected Result**: ✅ Shows price with current tax rates

---

## ✅ TEST 6: Payment Calculation (Fix #3)

**What to Test**: Payment validation and calculation

### Test Case 6.1: Negative Payment
1. Open a reservation with balance due
2. Try to record payment: -100 FCFA
3. Submit

**Expected Result**: ❌ Should be prevented (HTML validation)

### Test Case 6.2: Overpayment
1. Reservation total: 50,000 FCFA
2. Already paid: 30,000 FCFA
3. Try to pay: 25,000 FCFA (exceeds 20,000 balance)
4. Submit

**Expected Result**: ❌ Error: "Payment exceeds balance"

### Test Case 6.3: Valid Payment
1. Balance: 20,000 FCFA
2. Pay: 10,000 FCFA
3. Submit

**Expected Result**: ✅ Payment recorded, balance updated to 10,000 FCFA

---

## ✅ TEST 7: Overlapping Booking Validation (Fix #2)

**What to Test**: Cannot assign same room to overlapping dates

### Test Case 7.1: Overlapping Dates
1. Create reservation A: Room 101, Nov 1-5
2. Try to create reservation B: Room 101, Nov 3-7
3. Try to assign Room 101 to reservation B

**Expected Result**: ❌ Error: "Room not available for selected dates"

### Test Case 7.2: Non-overlapping Dates
1. Reservation A: Room 101, Nov 1-5
2. Reservation B: Room 101, Nov 6-10
3. Assign Room 101 to reservation B

**Expected Result**: ✅ Room assigned successfully

---

## ✅ TEST 8: Concurrency in Room Assignment (Fix #1, #7)

**What to Test**: Pessimistic locking prevents race conditions

### Test Case 8.1: Simultaneous Assignment (Manual)
1. Open two browser tabs/windows
2. Tab 1: Start assigning Room 101 to Booking A
3. Tab 2: Immediately try to assign Room 101 to Booking B
4. Submit both

**Expected Result**: ✅ Only one succeeds, other gets error

### Test Case 8.2: Check Active Booking
1. Create reservation with Room 101, status CHECKED_IN
2. Try to assign Room 101 to another reservation

**Expected Result**: ❌ Error: "Room has an active booking"

---

## ✅ TEST 9: Database Indexes (Fix #14)

**What to Test**: Query performance with indexes

### Test Case 9.1: Check Indexes Exist
Run in database:
```sql
SELECT indexname, indexdef 
FROM pg_indexes 
WHERE tablename = 'bookings' 
AND indexname LIKE 'idx_%';
```

**Expected Result**: ✅ Shows indexes:
- idx_bookings_dates_status
- idx_bookings_room_dates
- idx_bookings_status_checkin
- idx_bookings_guest_email
- idx_bookings_reference
- idx_bookings_room_type
- idx_bookings_overlap_check

### Test Case 9.2: Performance Test
1. Create 100+ reservations
2. Search by email
3. Filter by date range
4. Check query speed

**Expected Result**: ✅ Queries return in < 100ms

---

## ✅ TEST 10: Soft Delete (Fix #15)

**What to Test**: Deleted bookings are soft-deleted, not hard-deleted

### Test Case 10.1: Delete Reservation
1. Create a test reservation
2. Delete it from admin panel
3. Check database:
```sql
SELECT id, deleted, deleted_at, deleted_by 
FROM bookings 
WHERE id = [reservation_id];
```

**Expected Result**: ✅ Record still exists with:
- deleted = true
- deleted_at = timestamp
- deleted_by = username (or null if not implemented)

### Test Case 10.2: Soft-Deleted Not Shown
1. Delete a reservation
2. Go to reservations list
3. Check if deleted reservation appears

**Expected Result**: ✅ Deleted reservation is hidden from list

---

## ✅ TEST 11: Audit Trail (Fix #16)

**What to Test**: Created_by and last_modified_by fields are populated

### Test Case 11.1: Check Audit Fields
1. Create a new reservation
2. Check database:
```sql
SELECT id, created_by, created_at, last_modified_by, updated_at 
FROM bookings 
WHERE id = [reservation_id];
```

**Expected Result**: ✅ Fields populated:
- created_by = username (or null if not implemented)
- created_at = timestamp
- last_modified_by = username
- updated_at = timestamp

---

## ✅ TEST 12: Atomicity in Check-In (Fix #5)

**What to Test**: Check-in operations are atomic (all or nothing)

### Test Case 12.1: Successful Check-In
1. Find CONFIRMED reservation
2. Click Check-In
3. Verify:
   - Status changed to CHECKED_IN
   - Room status changed to OCCUPIED
   - Guest record created/updated
   - Timestamp recorded

**Expected Result**: ✅ All changes applied together

### Test Case 12.2: Failed Check-In (simulate error)
1. Disconnect database temporarily
2. Try to check in
3. Reconnect database
4. Check reservation status

**Expected Result**: ✅ No partial changes (status still CONFIRMED)

---

## ✅ TEST 13: Date Timezone Consistency

**What to Test**: All dates use Africa/Ndjamena timezone

### Test Case 13.1: Check Timestamps
1. Create reservation
2. Check timestamps in UI
3. Compare with database timestamps

**Expected Result**: ✅ All times shown in Chad timezone (UTC+1)

### Test Case 13.2: Payment Timestamps
1. Record a payment
2. Check payment timestamp display

**Expected Result**: ✅ Shows time in Africa/Ndjamena timezone

---

## 🔍 REGRESSION TESTS

### Test Existing Functionality Still Works

#### RT-1: Create Reservation
- [ ] Can create reservation with all required fields
- [ ] Booking reference is generated
- [ ] Status is PENDING by default

#### RT-2: Update Reservation
- [ ] Can edit guest information
- [ ] Can change dates (if no conflicts)
- [ ] Can update room assignment

#### RT-3: Cancel Reservation
- [ ] Can cancel reservation
- [ ] Status changes to CANCELLED
- [ ] Room becomes available
- [ ] Cancellation reason is saved

#### RT-4: Check-Out
- [ ] Can check out guest
- [ ] Status changes to CHECKED_OUT
- [ ] Room status changes to CLEANING
- [ ] Final payment is recorded

#### RT-5: Search and Filter
- [ ] Can search by guest name
- [ ] Can search by email
- [ ] Can search by booking reference
- [ ] Can filter by status
- [ ] Can filter by date range

#### RT-6: Pagination
- [ ] Shows 10 items per page
- [ ] Can navigate between pages
- [ ] Total count is correct

---

## 📊 PERFORMANCE TESTS

### P-1: Load Test
1. Create 500+ reservations
2. Navigate to reservations page
3. Measure load time

**Expected**: < 2 seconds

### P-2: Search Performance
1. With 500+ reservations
2. Search by email
3. Measure response time

**Expected**: < 500ms

### P-3: Concurrent Users
1. Have 5 users access system simultaneously
2. Each creates a reservation
3. Check for conflicts

**Expected**: All succeed without errors

---

## 🐛 EDGE CASES

### E-1: Same-Day Check-In/Check-Out
1. Check-in: Nov 1, 14:00
2. Check-out: Nov 1, 16:00
3. Try to create

**Expected**: ❌ Error (minimum 1 night)

### E-2: Past Date Booking
1. Try to create reservation with check-in date in the past
2. Submit

**Expected**: ❌ Error: "Check-in cannot be in the past"

### E-3: Maximum Guests
1. Set Adults: 10, Kids: 10
2. Try to book

**Expected**: ❌ Error: "Exceeds room capacity"

### E-4: Zero Guests
1. Set Adults: 0, Kids: 0
2. Try to book

**Expected**: ❌ Error: "At least 1 adult required"

### E-5: Special Characters in Name
1. Guest name: "O'Brien-Smith"
2. Create reservation

**Expected**: ✅ Accepted and saved correctly

### E-6: Very Long Stay
1. Check-in: Nov 1
2. Check-out: Jan 30 (90 nights exactly)
3. Submit

**Expected**: ✅ Accepted (exactly 90 nights)

### E-7: 91 Nights
1. Check-in: Nov 1
2. Check-out: Jan 31 (91 nights)
3. Submit

**Expected**: ❌ Error: "Maximum stay is 90 nights"

---

## 📝 TEST EXECUTION CHECKLIST

### Before Testing
- [ ] Backend running and accessible
- [ ] Frontend running and accessible
- [ ] Database has test data
- [ ] Can login as admin
- [ ] Browser console is open (check for errors)

### During Testing
- [ ] Document all failures
- [ ] Take screenshots of errors
- [ ] Note console errors
- [ ] Check network tab for failed requests

### After Testing
- [ ] All critical tests passed
- [ ] All important tests passed
- [ ] Edge cases handled correctly
- [ ] Performance is acceptable
- [ ] No console errors

---

## 🎯 SUCCESS CRITERIA

✅ **PASS**: All 16 fixes work as expected  
✅ **PASS**: No regressions in existing functionality  
✅ **PASS**: All edge cases handled  
✅ **PASS**: Performance is acceptable  
✅ **PASS**: No critical bugs found

---

## 📋 QUICK TEST SCRIPT

For rapid testing, run these 5 critical tests:

1. **Capacity**: Try to book 5 guests in 2-person room → Should fail
2. **Stay Length**: Try to book 100 nights → Should fail
3. **Email**: Use "test@" → Should fail
4. **Payment**: Try to overpay → Should fail
5. **Soft Delete**: Delete reservation → Should still exist in DB

If all 5 pass, system is likely working correctly.

---

**Testing Date**: October 30, 2025  
**Tester**: [Your Name]  
**Status**: Ready for Testing  
**Estimated Time**: 2-3 hours for complete testing
