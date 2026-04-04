import React from 'react';
import { formatCountry } from '../../lib/formatters';

/**
 * Reusable component to display guest contact and address in section format
 * (for ViewReservationModal style)
 * 
 * @param {Object} reservation - The reservation object containing guest details
 * @param {string} email - Email address
 * @param {string} phone - Phone number
 */
export default function GuestContactSection({ reservation, email, phone }) {
  if (!reservation && !email && !phone) return null;

  const guestEmail = email || reservation?.guestEmail;
  const guestPhone = phone || reservation?.guestPhone;
  
  const city = reservation?.city;
  const zipCode = reservation?.zipCode;
  const country = formatCountry(reservation?.country);
  
  const hasAddress = city || zipCode || country;

  return (
    <>
      {/* Address Information - Always show container */}
      <div className="section">
        <h2>Address</h2>
        {hasAddress ? (
          <div className="muted" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {city && <span><strong>Ville:</strong> {city}</span>}
            {zipCode && <span><strong>Code Postal:</strong> {zipCode}</span>}
            {country && <span><strong>Pays:</strong> {country}</span>}
          </div>
        ) : (
          <p className="muted">
            <span style={{ color: '#9ca3af' }}>—</span>
          </p>
        )}
      </div>
    </>
  );
}
