import http from './http';

const ALL = '/api/admin/contact-messages';

export const fetchMessages = async () => (await http.get(ALL)).data;

export const markAsRead = (id) => http.patch(`${ALL}/${id}/read`);

export const deleteMessage = (id) => http.delete(`${ALL}/${id}`);
