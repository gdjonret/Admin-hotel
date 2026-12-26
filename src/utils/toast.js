// The short messages at the top of the page, the only way to show them.
import { toast as toastify } from 'react-toastify';

const show = (type, autoClose) => (message, options) => toastify[type](message, { autoClose, ...options });

export const toast = {
  success: show('success', 5000),
  info: show('info', 5000),
  error: show('error', 8000), // a problem needs more time to be read
  dismiss: (id) => toastify.dismiss(id)
};
