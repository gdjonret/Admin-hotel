// How amounts, numbers and names are written everywhere.
const NBSP = '\u00a0';

/** « 50 000 », on one line and with spaces that stay readable in large figures. */
export const formatNumber = (value) =>
  Math.round(Number(value) || 0).toLocaleString('fr-FR').replace(/[\u202f\s]/g, NBSP);

/** « 50 000 FCFA » */
export const formatFCFA = (amount) => `${formatNumber(amount)}${NBSP}FCFA`;

/** The server writes « n'ont » with the straight sign of the keyboard. */
export const withApostrophes = (text) => String(text || '').replace(/(\p{L})'(?=\p{L})/gu, '$1’');

/** « +235 66 00 00 15 » for a number of Chad; other numbers as they were written. */
export function formatPhone(number) {
  const chad = String(number || '').replace(/[^\d+]/g, '').match(/^(?:\+|00)?235(\d{2})(\d{2})(\d{2})(\d{2})$/);
  return chad ? `+235\u00a0${chad.slice(1).join('\u00a0')}` : number || '';
}

/**
 * The name of a type of room as the website writes it. Bookings keep the exact name
 * saved with the type, so this is only for reading.
 */
export const formatRoomType = (name) => {
  if (!name?.trim()) return '—';
  // Only the two usual types: « Deluxe Twin » must not look like « Deluxe »
  const usual = name.trim().match(/^(?:chambre )?(deluxe|standard)(?: single)?(?: room)?$/i)?.[1].toLowerCase();
  return usual ? `Chambre ${usual[0].toUpperCase()}${usual.slice(1)}` : name.trim();
};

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
