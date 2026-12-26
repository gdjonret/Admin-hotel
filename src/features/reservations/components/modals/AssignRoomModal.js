// Gives a booking one of the rooms that are free for its dates.
import React, { useEffect, useState } from 'react';
import http from '../../../../api/http';
import FormWindow, { Section } from '../../../../components/forms/FormWindow';
import { Options } from '../../../../components/forms/fields';
import { useRooms } from '../../../../context/RoomContext';
import { todayYmdTZ } from '../../../../lib/dates';
import { formatFCFA, formatRoomType } from '../../../../lib/formatters';
import { nightsText, stayText } from '../../bookings';

const typeName = (name) => String(name || '').replace(/ room$/i, '').trim().toLowerCase();

export default function AssignRoomModal({ reservation, onClose, onAssign }) {
  const { rooms } = useRooms();
  const { id, checkInDate, checkOutDate, roomNumber, roomTypeId, roomType } = reservation;
  const [choice, setChoice] = useState('');
  const [freeIds, setFreeIds] = useState(null);
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  // The dates decide: a room used today can be free later
  useEffect(() => {
    let active = true;
    http.get('/api/admin/rooms/available', { params: { checkInDate, checkOutDate, excludeBookingId: id } })
      .then(({ data }) => { if (active) setFreeIds(new Set((data || []).map((room) => room.id))); })
      .catch(() => {
        if (!active) return;
        setFreeIds(new Set());
        setProblem("Les chambres libres n’ont pas pu être chargées. Fermez cette fenêtre, puis réessayez.");
      });
    return () => { active = false; };
  }, [id, checkInDate, checkOutDate]);

  const free = rooms
    .filter((room) => freeIds?.has(room.id) && String(room.number) !== String(roomNumber || '')
      && (roomTypeId != null ? Number(room.roomTypeId) === Number(roomTypeId) : typeName(room.type) === typeName(roomType)))
    .sort((a, b) => parseInt(a.number, 10) - parseInt(b.number, 10));

  const save = async () => {
    if (!choice) return;
    setSaving(true);
    try {
      await onAssign(choice);
    } finally {
      setSaving(false);
    }
  };

  const content = () => {
    if (!freeIds) return <p className="fw-muted" role="status">Recherche des chambres libres…</p>;
    if (free.length === 0) return !problem && <p>Aucune {roomNumber ? 'autre ' : ''}chambre du même type ({formatRoomType(roomType)}) n’est libre pour ces dates.</p>;
    return (
      <div className="fw-stack">
        <p className="fw-muted">
          Chambres libres du même type ({formatRoomType(roomType)}), {formatFCFA(reservation.pricePerNight || free[0].price)} la nuit
        </p>
        <Options label="Chambres libres" value={choice} onChange={setChoice} options={free.map((room) => [
          String(room.number), `Chambre ${room.number}`,
          room.capacity ? `${room.capacity} personne${room.capacity > 1 ? 's' : ''}` : ''
        ])} />
      </div>
    );
  };

  return (
    <FormWindow
      title={roomNumber ? 'Changer de chambre' : 'Choisir une chambre'}
      subtitle={[reservation.guestName, stayText([checkInDate, checkOutDate], todayYmdTZ('Africa/Ndjamena')),
        nightsText([checkInDate, checkOutDate]), roomNumber && `chambre actuelle ${roomNumber}`].filter(Boolean).join(', ')}
      error={problem}
      busy={saving}
      onClose={onClose}
      onSubmit={save}
      footer={(
        <>
          <button type="button" className="fw-button" onClick={onClose} disabled={saving}>Annuler</button>
          <button type="submit" className="fw-button fw-primary" disabled={saving || !choice}>
            {saving ? 'Attribution en cours…' : choice ? `Attribuer la chambre ${choice}` : 'Attribuer la chambre'}
          </button>
        </>
      )}
    >
      <Section>{content()}</Section>
    </FormWindow>
  );
}
