import http from './http';

const ALL = '/api/admin/users';

// A refusal of the server is left to the page, which shows it.
export const fetchUsers = async () => (await http.get(ALL)).data;

export const createUser = async (account) => (await http.post(ALL, account)).data;

export const updateUser = async (id, account) => (await http.put(`${ALL}/${id}`, account)).data;

export const changePassword = (id, password) => http.put(`${ALL}/${id}/password`, { password });

/** open: false when the person must no longer sign in. */
export const changeAccess = async (id, open) => (await http.put(`${ALL}/${id}/access`, { active: open })).data;
