import http from './http';

// A refusal of the server is left to the page, which shows it.
export const fetchStaff = async () => (await http.get('/api/admin/staff')).data;

export const createStaff = async (person) => (await http.post('/api/admin/staff', person)).data;

export const updateStaff = async (id, person) => (await http.put(`/api/admin/staff/${id}`, person)).data;

export const deleteStaff = (id) => http.delete(`/api/admin/staff/${id}`);
