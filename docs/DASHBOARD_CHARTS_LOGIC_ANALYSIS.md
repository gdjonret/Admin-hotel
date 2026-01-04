# Dashboard Charts Logic Analysis

## Overview
Analysis of two dashboard chart components:
1. **Statistiques Hebdomadaires des Réservations** (Weekly Reservation Statistics)
2. **Occupation Quotidienne des Chambres** (Daily Room Occupancy)

---

## 🔴 CRITICAL ISSUES FOUND

### Issue #1: Division by Zero in Trend Calculation
**Location:** `ReservationStatisticChart.js` lines 91-93

```javascript
const firstHalf = data.slice(0, 3).reduce((sum, item) => sum + item.checkIn, 0) / 3;
const secondHalf = data.slice(4).reduce((sum, item) => sum + item.checkIn, 0) / 3;
const trend = ((secondHalf - firstHalf) / firstHalf * 100).toFixed(1);
```

**Problem:**
- If `firstHalf` is 0 (no check-ins in first 3 days), division by zero occurs
- Results in `Infinity` or `NaN` being displayed as trend percentage
- Will show "NaN%" or "Infinity%" in the UI

**Impact:** HIGH - Breaks UI display, confusing for users

**Fix:**
```javascript
const firstHalf = data.slice(0, 3).reduce((sum, item) => sum + item.checkIn, 0) / 3;
const secondHalf = data.slice(4).reduce((sum, item) => sum + item.checkIn, 0) / 3;
const trend = firstHalf === 0 
  ? (secondHalf > 0 ? 100 : 0) 
  : ((secondHalf - firstHalf) / firstHalf * 100).toFixed(1);
```

---

### Issue #2: Division by Zero in Check-in/Check-out Ratio
**Location:** `ReservationStatisticChart.js` line 285

```javascript
<span className="stat-badge positive">+{Math.round((totalCheckIns / totalCheckOuts - 1) * 100)}%</span>
```

**Problem:**
- If `totalCheckOuts` is 0, division by zero occurs
- Results in `Infinity` or `NaN`
- Badge always shows "positive" class even when data is invalid

**Impact:** HIGH - Misleading metric display

**Fix:**
```javascript
{totalCheckOuts > 0 ? (
  <span className={`stat-badge ${totalCheckIns > totalCheckOuts ? 'positive' : 'neutral'}`}>
    {totalCheckIns > totalCheckOuts ? '+' : ''}{Math.round((totalCheckIns / totalCheckOuts - 1) * 100)}%
  </span>
) : (
  <span className="stat-badge neutral">N/A</span>
)}
```

---

### Issue #3: Incorrect Array Slicing for Trend Calculation
**Location:** `ReservationStatisticChart.js` line 92

```javascript
const firstHalf = data.slice(0, 3).reduce((sum, item) => sum + item.checkIn, 0) / 3;
const secondHalf = data.slice(4).reduce((sum, item) => sum + item.checkIn, 0) / 3;
```

**Problem:**
- `slice(0, 3)` gets indices 0, 1, 2 (Mon, Tue, Wed) - 3 days ✅
- `slice(4)` gets indices 4, 5, 6 (Fri, Sat, Sun) - 3 days ✅
- **BUT: Index 3 (Thursday) is completely skipped!**

**Impact:** MEDIUM - Inaccurate trend calculation, missing 1/7th of data

**Fix:**
```javascript
const firstHalf = data.slice(0, 4).reduce((sum, item) => sum + item.checkIn, 0) / 4;
const secondHalf = data.slice(3, 7).reduce((sum, item) => sum + item.checkIn, 0) / 4;
```
OR use a proper week split:
```javascript
const firstHalf = data.slice(0, 3).reduce((sum, item) => sum + item.checkIn, 0) / 3;
const secondHalf = data.slice(3, 7).reduce((sum, item) => sum + item.checkIn, 0) / 4;
```

---

### Issue #4: Empty Data Array Handling
**Location:** `ReservationStatisticChart.js` line 88

```javascript
const peakDay = data.reduce((max, item) => item.checkIn > max.checkIn ? item : max, data[0]);
```

**Problem:**
- If `data` array is empty or API fails, `data[0]` is `undefined`
- `reduce` will fail with undefined accumulator
- No fallback for empty data state

**Impact:** MEDIUM - App crash on empty data

**Fix:**
```javascript
const peakDay = data.length > 0 
  ? data.reduce((max, item) => item.checkIn > max.checkIn ? item : max, data[0])
  : { week: 'N/A', checkIn: 0 };
```

---

### Issue #5: Hardcoded Y-Axis Domain
**Location:** `ReservationStatisticChart.js` lines 204-205

```javascript
domain={[0, 150]}
ticks={[0, 50, 100, 150]}
```

**Problem:**
- Y-axis is hardcoded to max 150
- If check-ins exceed 150, data will be cut off
- If check-ins are always < 50, chart looks empty with wasted space

**Impact:** MEDIUM - Poor data visualization, misleading scale

**Fix:**
```javascript
const maxValue = Math.max(
  ...data.map(d => Math.max(d.checkIn, d.checkOut)),
  50 // Minimum scale
);
const yAxisMax = Math.ceil(maxValue / 50) * 50; // Round up to nearest 50

// In YAxis component:
domain={[0, yAxisMax]}
ticks={Array.from({ length: 4 }, (_, i) => (yAxisMax / 3) * i)}
```

---

### Issue #6: Today Detection Logic Flaw
**Location:** `RoomStatsPieChart.js` lines 46-48

```javascript
const todayDayOfWeek = new Date().getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
const dayIndex = todayDayOfWeek === 0 ? 6 : todayDayOfWeek - 1; // Convert to Mon=0, Sun=6
const todayData = translatedData[dayIndex];
```

**Problem:**
- Assumes backend returns data in Mon-Sun order starting at index 0
- If backend returns data in different order or incomplete week, wrong day is selected
- No validation that `translatedData[dayIndex]` exists

**Impact:** MEDIUM - Wrong day highlighted as "today"

**Fix:**
```javascript
// Get current day name in French
const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const todayName = dayNames[new Date().getDay()];

// Find today's data by matching day name
const todayData = translatedData.find(item => item.day === todayName) || translatedData[0];
```

---

### Issue #7: No Loading State for Charts
**Location:** Both chart components

**Problem:**
- Charts render with default empty data `[{ week: 'Lun', checkIn: 0, checkOut: 0 }, ...]`
- While loading, users see a chart with all zeros
- No visual indication that data is being fetched

**Impact:** LOW - Poor UX, looks like no data exists

**Fix:**
```javascript
if (loading) {
  return (
    <div className="chart-container pro-chart">
      <div className="chart-loading">
        <div className="spinner"></div>
        <p>Chargement des données...</p>
      </div>
    </div>
  );
}
```

---

### Issue #8: API Error Handling Insufficient
**Location:** Both components

**Problem:**
- On API error, components silently fail and keep default/old data
- No error message shown to user
- User doesn't know if data is stale or current

**Impact:** LOW - User confusion about data freshness

**Fix:**
```javascript
const [error, setError] = useState(null);

// In fetch function:
catch (error) {
  console.error('Error fetching weekly stats:', error);
  setError('Impossible de charger les données. Réessayez plus tard.');
}

// In render:
{error && (
  <div className="chart-error">
    <MdWarning />
    <p>{error}</p>
    <button onClick={fetchWeeklyData}>Réessayer</button>
  </div>
)}
```

---

## ⚠️ LOGIC CONCERNS

### Concern #1: Inconsistent Refresh Intervals
**Location:** Both components

**Current:**
- ReservationStatisticChart: 5 minutes (300000ms)
- RoomStatsPieChart: 5 minutes (300000ms)
- Dashboard stats: 5 minutes (300000ms)

**Issue:**
- All refresh at same interval but not synchronized
- Could cause 3 simultaneous API calls every 5 minutes
- No stagger or coordination

**Recommendation:**
- Stagger refresh times (e.g., 0s, 100s, 200s offsets)
- OR use a single data fetch in parent with props drilling
- OR implement a shared data cache/context

---

### Concern #2: Timezone Handling Inconsistency
**Location:** `ReservationStatisticChart.js` lines 45-49

```javascript
const today = new Date();
const currentDay = today.getDay(); // Uses local timezone
const mondayOffset = currentDay === 0 ? -6 : 1 - currentDay;
```

**Issue:**
- Uses local browser timezone for week calculation
- Backend might use different timezone (Africa/Ndjamena)
- Could cause day mismatch if user is in different timezone

**Recommendation:**
- Backend should send week start/end dates
- Frontend should not calculate week boundaries
- OR explicitly use Africa/Ndjamena timezone

---

### Concern #3: French Translation Hardcoded
**Location:** Both components

**Issue:**
- Day names hardcoded in French
- No i18n support for other languages
- Translation logic duplicated in both components

**Recommendation:**
- Use i18n library (react-i18next)
- Centralize translations
- Backend should return day names in requested locale

---

## 📊 DATA FLOW ISSUES

### Issue #9: No Data Validation
**Location:** Both components

**Problem:**
- No validation that API response has expected structure
- Assumes `response.data` is always an array
- Assumes each item has required fields

**Example Risk:**
```javascript
if (response.data && response.data.length > 0) {
  // What if response.data is not an array?
  // What if items don't have 'checkIn' or 'week' fields?
}
```

**Fix:**
```javascript
if (Array.isArray(response.data) && response.data.length > 0) {
  const validData = response.data.filter(item => 
    item.week && 
    typeof item.checkIn === 'number' && 
    typeof item.checkOut === 'number'
  );
  
  if (validData.length > 0) {
    setData(validData);
  }
}
```

---

## 🎯 RECOMMENDATIONS

### Priority 1 (Critical - Fix Immediately):
1. ✅ Fix division by zero in trend calculation
2. ✅ Fix division by zero in check-in/check-out ratio
3. ✅ Fix array slicing bug (skipping Thursday)
4. ✅ Add empty data array handling

### Priority 2 (High - Fix Soon):
5. ✅ Fix hardcoded Y-axis domain
6. ✅ Fix today detection logic
7. ✅ Add data validation
8. ✅ Add loading states

### Priority 3 (Medium - Improve):
9. ⚠️ Improve error handling with user feedback
10. ⚠️ Coordinate refresh intervals
11. ⚠️ Fix timezone handling

### Priority 4 (Low - Nice to Have):
12. 💡 Implement i18n for translations
13. 💡 Add data caching
14. 💡 Add chart export functionality

---

## 🔧 SUGGESTED FIXES

### Fix #1: Safe Trend Calculation
```javascript
// ReservationStatisticChart.js
const calculateTrend = (data) => {
  if (!data || data.length < 7) return { value: 0, isPositive: false };
  
  const firstHalf = data.slice(0, 3).reduce((sum, item) => sum + (item.checkIn || 0), 0) / 3;
  const secondHalf = data.slice(3, 7).reduce((sum, item) => sum + (item.checkIn || 0), 0) / 4;
  
  if (firstHalf === 0) {
    return { 
      value: secondHalf > 0 ? 100 : 0, 
      isPositive: secondHalf > 0 
    };
  }
  
  const trendValue = parseFloat(((secondHalf - firstHalf) / firstHalf * 100).toFixed(1));
  return { 
    value: Math.abs(trendValue), 
    isPositive: trendValue > 0 
  };
};

const trendData = calculateTrend(data);
```

### Fix #2: Safe Ratio Display
```javascript
// ReservationStatisticChart.js
const renderRatio = (checkIns, checkOuts) => {
  if (checkOuts === 0) {
    return <span className="stat-badge neutral">N/A</span>;
  }
  
  const ratio = (checkIns / checkOuts - 1) * 100;
  const isPositive = ratio > 0;
  
  return (
    <span className={`stat-badge ${isPositive ? 'positive' : ratio < 0 ? 'negative' : 'neutral'}`}>
      {isPositive ? '+' : ''}{Math.round(ratio)}%
    </span>
  );
};
```

### Fix #3: Dynamic Y-Axis
```javascript
// ReservationStatisticChart.js
const calculateYAxisDomain = (data) => {
  const maxValue = Math.max(
    ...data.flatMap(d => [d.checkIn || 0, d.checkOut || 0]),
    50 // Minimum scale
  );
  
  // Round up to nearest 50
  const yMax = Math.ceil(maxValue / 50) * 50;
  
  return {
    domain: [0, yMax],
    ticks: [0, yMax / 3, (yMax / 3) * 2, yMax]
  };
};

const yAxisConfig = calculateYAxisDomain(data);
```

---

## 📈 PERFORMANCE CONSIDERATIONS

1. **Multiple Re-renders**: Charts re-render on every data update
   - Consider memoization with `useMemo` for expensive calculations
   
2. **Large Data Sets**: No pagination or data limiting
   - Current: 7 days (manageable)
   - Future: If expanding to monthly/yearly, add data aggregation

3. **Memory Leaks**: Intervals not always cleaned up properly
   - Ensure all `setInterval` have corresponding `clearInterval` in cleanup

---

## ✅ WHAT'S WORKING WELL

1. **Responsive Design**: Charts adapt to container size
2. **Visual Polish**: Gradients, animations, and styling are professional
3. **Tooltips**: Custom tooltips provide good detail
4. **French Localization**: UI text is properly translated
5. **Auto-refresh**: Data stays current with 5-minute intervals

---

## 🎓 CONCLUSION

**Overall Assessment:** The charts are visually polished but have several critical logic flaws that could cause crashes or display incorrect data.

**Risk Level:** 🔴 HIGH
- Division by zero errors can crash the UI
- Data validation is insufficient
- Edge cases not handled

**Recommended Action:**
1. Apply Priority 1 fixes immediately (division by zero, array slicing)
2. Add comprehensive data validation
3. Implement proper error handling
4. Add unit tests for calculation functions

**Estimated Fix Time:** 2-3 hours for all Priority 1 & 2 fixes
