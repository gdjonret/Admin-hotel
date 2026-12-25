import http from './http';

export const fetchGuests = async () => (await http.get('/api/admin/guests')).data;

// A refusal of the server is left to the page, which shows it.
export const createGuest = async (guest) => (await http.post('/api/admin/guests', guest)).data;

export const updateGuest = async (id, guest) => (await http.put(`/api/admin/guests/${id}`, guest)).data;

export const deleteGuest = (id) => http.delete(`/api/admin/guests/${id}`);
