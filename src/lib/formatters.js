// src/lib/formatters.js

// Format currency (e.g. USD, EUR, CFA)
export function formatCurrency(amount, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

// Format FCFA currency (West African CFA franc)
export function formatFCFA(amount) {
  if (amount === null || amount === undefined) return "0 FCFA";
  
  const num = Number(amount);
  if (isNaN(num)) return "0 FCFA";
  
  // Format with thousands separator and no decimals (FCFA doesn't use decimals)
  return new Intl.NumberFormat("fr-FR", {
    style: "decimal",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(num) + " FCFA";
}

// Format balance (alias for FCFA)
export function formatBalance(amount) {
  return formatFCFA(amount);
}

/** « +235 66 00 00 15 » for a number of Chad; other numbers as they were written. */
export function formatPhone(number) {
  const chad = String(number || '').replace(/[^\d+]/g, '').match(/^(?:\+|00)?235(\d{2})(\d{2})(\d{2})(\d{2})$/);
  return chad ? `+235\u00a0${chad.slice(1).join('\u00a0')}` : number || '';
}

// Format guest name (capitalize first/last)
export function formatGuestName(first, last) {
  return `${first} ${last}`.trim().replace(/\b\w/g, (c) => c.toUpperCase());
}

// Format room type (return as-is from database)
export function formatRoomType(roomType) {
  if (!roomType) return "—";
  
  // Return the room type exactly as stored in the database
  return roomType;
}

// Get short room type label (for compact displays)
export function getShortRoomType(roomType) {
  if (!roomType) return "—";
  
  // Extract just the main type (e.g., "DELUXE SINGLE ROOM" -> "Deluxe")
  const mainType = roomType
    .replace(/\s+SINGLE\s+/i, ' ')
    .replace(/\s+ROOM$/i, '')
    .trim()
    .split(' ')[0];
  
  return mainType.charAt(0).toUpperCase() + mainType.slice(1).toLowerCase();
}

// Format country - converts country codes to full names
export function formatCountry(countryInput) {
  if (!countryInput) return "";
  
  const input = countryInput.trim().toUpperCase();
  
  // Common country code mappings
  const countryMap = {
    'TD': 'Tchad',
    'CHAD': 'Tchad',
    'FR': 'France',
    'FRANCE': 'France',
    'CM': 'Cameroun',
    'CAMEROON': 'Cameroun',
    'CAMEROUN': 'Cameroun',
    'NL': 'Pays-Bas',
    'NETHERLANDS': 'Pays-Bas',
    'BE': 'Belgique',
    'BELGIUM': 'Belgique',
    'BELGIQUE': 'Belgique',
    'CA': 'Canada',
    'CANADA': 'Canada',
    'US': 'États-Unis',
    'USA': 'États-Unis',
    'UNITED STATES': 'États-Unis',
    'GB': 'Royaume-Uni',
    'UK': 'Royaume-Uni',
    'UNITED KINGDOM': 'Royaume-Uni',
    'DE': 'Allemagne',
    'GERMANY': 'Allemagne',
    'ALLEMAGNE': 'Allemagne',
    'IT': 'Italie',
    'ITALY': 'Italie',
    'ITALIE': 'Italie',
    'ES': 'Espagne',
    'SPAIN': 'Espagne',
    'ESPAGNE': 'Espagne',
    'SN': 'Sénégal',
    'SENEGAL': 'Sénégal',
    'SÉNÉGAL': 'Sénégal',
    'CI': 'Côte d\'Ivoire',
    'IVORY COAST': 'Côte d\'Ivoire',
    'BF': 'Burkina Faso',
    'BURKINA FASO': 'Burkina Faso',
    'ML': 'Mali',
    'MALI': 'Mali',
    'NE': 'Niger',
    'NIGER': 'Niger',
    'NG': 'Nigéria',
    'NIGERIA': 'Nigéria',
    'NIGÉRIA': 'Nigéria',
    'GA': 'Gabon',
    'GABON': 'Gabon',
    'CG': 'Congo',
    'CONGO': 'Congo',
    'CD': 'République Démocratique du Congo',
    'DRC': 'République Démocratique du Congo',
    'CF': 'République Centrafricaine',
    'CAR': 'République Centrafricaine',
  };
  
  // Return mapped value or original input if not found
  return countryMap[input] || countryInput;
}
// Payment methods keep their saved value; only the label is translated
const PAYMENT_LABELS = {
  'cash': 'Espèces',
  'card': 'Carte bancaire',
  'credit card': 'Carte de crédit',
  'debit card': 'Carte de débit',
  'bank transfer': 'Virement bancaire',
  'transfer': 'Virement bancaire',
  'mobile money': 'Mobile Money'
};

export function formatPaymentMethod(method) {
  if (!method) return "—";
  return PAYMENT_LABELS[String(method).toLowerCase().replace(/_/g, ' ')] || method;
}
