import { useCallback, useEffect, useRef, useState } from 'react';
import { getAllReservations } from '../../../../api/reservations';
import { toBooking } from '../../bookings';

/** Every booking, loaded once and refreshed after each change or when the page is seen again. */
export function useBookings() {
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState('loading');
  const lastRequest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++lastRequest.current;
    try {
      const data = await getAllReservations();
      // An older answer must not replace a newer one
      if (request !== lastRequest.current) return;
      setBookings(data.map(toBooking));
      setStatus('ready');
    } catch (error) {
      if (request === lastRequest.current) setStatus('error');
    }
  }, []);

  useEffect(() => {
    reload();
    const onVisible = () => { if (document.visibilityState === 'visible') reload(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [reload]);

  return { bookings, status, reload };
}
