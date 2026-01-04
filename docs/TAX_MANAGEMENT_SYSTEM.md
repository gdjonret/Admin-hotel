# Tax Management System - Complete Guide

## 🎯 Overview

The Tax Management System allows the hotel owner to:
- ✅ Pre-define multiple taxes (VAT, City Tax, Service Charge, etc.)
- ✅ Enable/disable taxes with one click
- ✅ Apply taxes automatically to all bookings
- ✅ Show detailed tax breakdown on invoices
- ✅ Manage from Admin Dashboard

---

## 📊 Tax Configuration Options

### Tax Types:

1. **PERCENTAGE** - Tax as % of amount
   - Example: VAT 18% on 100,000 FCFA = 18,000 FCFA
   
2. **FIXED** - Fixed amount per booking/night
   - Example: Tourism Tax 2,000 FCFA per night

### Applies To:

1. **ROOM_RATE** - Applied to room rate only
   - Example: City Tax 5% on room rate
   
2. **SUBTOTAL** - Applied to subtotal (room rate + other charges)
   - Example: VAT 18% on subtotal
   
3. **TOTAL** - Applied to final total
   - Example: Service charge on everything

### Tax Behavior:

- **Inclusive**: Tax already included in displayed price
- **Exclusive**: Tax added on top of displayed price (default)

---

## 💡 Example Tax Configurations

### Configuration 1: Chad Standard Taxes

```
┌─────────────────┬──────────┬──────┬────────────┬─────────┐
│ Tax Name        │ Type     │ Rate │ Applies To │ Enabled │
├─────────────────┼──────────┼──────┼────────────┼─────────┤
│ VAT             │ %        │ 18%  │ SUBTOTAL   │ ✅ Yes  │
│ City Tax        │ %        │ 5%   │ ROOM_RATE  │ ✅ Yes  │
│ Service Charge  │ %        │ 10%  │ SUBTOTAL   │ ❌ No   │
│ Tourism Tax     │ Fixed    │ 2000 │ ROOM_RATE  │ ❌ No   │
└─────────────────┴──────────┴──────┴────────────┴─────────┘
```

### Price Calculation Example:

**Booking Details:**
- Room: Deluxe Single
- Rate: 25,000 FCFA/night
- Nights: 3
- Extra Charges: 10,000 FCFA (minibar)

**Calculation:**
```
Room Rate (3 nights × 25,000):        75,000 FCFA
City Tax (5% of room rate):          + 3,750 FCFA
                                     ──────────────
Subtotal:                             78,750 FCFA
Extra Charges:                      + 10,000 FCFA
                                     ──────────────
Subtotal with charges:                88,750 FCFA
VAT (18% of subtotal):              + 15,975 FCFA
                                     ──────────────
TOTAL:                               104,725 FCFA
```

---

## 🖥️ Admin Dashboard - Tax Management UI

### Tax List View:

```
┌─────────────────────────────────────────────────────────────┐
│  Tax Configuration                                          │
│  ─────────────────────────────────────────────────────────  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ VAT (18%)                                    [✓ ON]  │  │
│  │ Value Added Tax applied to subtotal                  │  │
│  │ Type: Percentage | Rate: 18% | Applies: Subtotal    │  │
│  │ [Edit] [Delete]                                      │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ City Tax (5%)                                [✓ ON]  │  │
│  │ N'Djamena City Tax                                   │  │
│  │ Type: Percentage | Rate: 5% | Applies: Room Rate    │  │
│  │ [Edit] [Delete]                                      │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │ Service Charge (10%)                         [  OFF] │  │
│  │ Service Charge applied to subtotal                   │  │
│  │ Type: Percentage | Rate: 10% | Applies: Subtotal    │  │
│  │ [Edit] [Delete]                                      │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  [+ Add New Tax]                                            │
└─────────────────────────────────────────────────────────────┘
```

### Add/Edit Tax Form:

```
┌─────────────────────────────────────────────────────────────┐
│  Add New Tax                                                │
│  ─────────────────────────────────────────────────────────  │
│                                                              │
│  Tax Name: [________________]                               │
│  Description: [_____________________________________]        │
│                                                              │
│  Tax Type:  ( ) Percentage  ( ) Fixed Amount                │
│  Rate: [_____] %  or  [_____] FCFA                         │
│                                                              │
│  Applies To:                                                │
│    ( ) Room Rate Only                                       │
│    ( ) Subtotal (Room + Charges)                           │
│    ( ) Final Total                                          │
│                                                              │
│  [✓] Tax is Enabled                                        │
│  [ ] Tax is Inclusive (already in price)                   │
│                                                              │
│  Display Order: [___]                                       │
│                                                              │
│  [Cancel]  [Save Tax]                                       │
└─────────────────────────────────────────────────────────────┘
```

---

## 📱 Public Website - Tax Display

### On Booking Page:

```
┌─────────────────────────────────────────────────────────────┐
│  DELUXE SINGLE                                              │
│  ─────────────────────────────────────────────────────────  │
│                                                              │
│  25,000 FCFA/night                                          │
│  + taxes                                                     │
│                                                              │
│  [Book Now]                                                 │
└─────────────────────────────────────────────────────────────┘
```

### On Checkout Page:

```
┌─────────────────────────────────────────────────────────────┐
│  Booking Summary                                            │
│  ─────────────────────────────────────────────────────────  │
│                                                              │
│  Room Rate (3 nights × 25,000):        75,000 FCFA         │
│  City Tax (5%):                       + 3,750 FCFA         │
│                                        ──────────           │
│  Subtotal:                             78,750 FCFA         │
│  VAT (18%):                          + 14,175 FCFA         │
│                                        ──────────           │
│  TOTAL:                                92,925 FCFA         │
│                                                              │
│  [Confirm Booking]                                          │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔧 Implementation Steps

### Step 1: Backend (Already Created ✅)
- ✅ TaxConfigEntity.java
- ✅ V31 migration SQL
- ⏳ TaxConfigRepository.java (need to create)
- ⏳ TaxService.java (need to create)
- ⏳ AdminTaxController.java (need to create)

### Step 2: Admin Frontend (To Create)
- ⏳ TaxManagement.js component
- ⏳ Tax list view
- ⏳ Add/Edit tax form
- ⏳ Enable/Disable toggle
- ⏳ API integration

### Step 3: Public Frontend (To Create)
- ⏳ Update price calculation to include taxes
- ⏳ Show tax breakdown on checkout
- ⏳ Display "+ taxes" on room cards

### Step 4: Integration
- ⏳ Modify BookingService to apply taxes
- ⏳ Update invoice generation
- ⏳ Add tax breakdown to confirmation email

---

## 🎯 Use Cases

### Use Case 1: Enable VAT

**Admin Action:**
1. Goes to Settings → Tax Configuration
2. Finds "VAT (18%)"
3. Toggles switch to ON
4. Clicks Save

**Result:**
- All new bookings include 18% VAT
- Checkout page shows VAT breakdown
- Invoices include VAT line item

### Use Case 2: Add New Tax

**Admin Action:**
1. Goes to Settings → Tax Configuration
2. Clicks "+ Add New Tax"
3. Fills form:
   - Name: "Environmental Fee"
   - Type: Fixed
   - Amount: 1,000 FCFA
   - Applies To: Room Rate
4. Clicks Save

**Result:**
- New tax appears in list
- Applied to all bookings automatically
- Shows on invoices

### Use Case 3: Temporarily Disable Service Charge

**Admin Action:**
1. Finds "Service Charge (10%)"
2. Toggles switch to OFF
3. Confirms

**Result:**
- Service charge no longer applied
- Existing bookings keep their original charges
- New bookings don't include service charge

---

## 💰 Financial Benefits

### For the Hotel:
- ✅ Accurate tax collection
- ✅ Compliance with local tax laws
- ✅ Transparent pricing
- ✅ Easy tax reporting

### For Guests:
- ✅ Clear price breakdown
- ✅ No surprises at checkout
- ✅ Understand what they're paying for

---

## 🔐 Security & Permissions

### Who Can Manage Taxes?
- ✅ Owner/Admin only
- ❌ Receptionists cannot modify
- ❌ Public users cannot see configuration

### Audit Trail:
- Log all tax changes
- Track who enabled/disabled taxes
- Record when rates were modified

---

## 📊 Reporting

### Tax Reports Available:
1. **Tax Collection Report**
   - Total VAT collected
   - Total City Tax collected
   - By date range

2. **Tax Breakdown by Booking**
   - See taxes per booking
   - Export for accounting

3. **Tax Compliance Report**
   - For government submission
   - Quarterly/Annual summaries

---

## 🚀 Next Steps

Would you like me to:
1. ✅ Create the remaining backend files (Repository, Service, Controller)?
2. ✅ Build the Admin UI for tax management?
3. ✅ Update the booking flow to calculate taxes?
4. ✅ Add tax breakdown to invoices?

Let me know which part you'd like me to implement first!
