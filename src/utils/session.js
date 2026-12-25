// Keeps an ended sign-in from looking like an empty hotel.

const LOGIN_PATH = '/login';
let ending = false;

/** True when the sign-in token is unreadable or past its end time. */
export const isTokenExpired = (token, now = Date.now()) => {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(part));
    return typeof exp === 'number' && exp * 1000 <= now;
  } catch {
    return true;
  }
};

export const clearSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

/** True when the server refused a request because the sign-in is over. */
export const isSessionOver = (status, url = '') => {
  const token = localStorage.getItem('token');
  // Nobody signed in (sign-up and forgotten password pages): nothing to end
  if (!token || url.includes('/api/auth/')) return false;
  if (status === 401) return true;
  // Older server versions answer 403 when the sign-in has expired
  return status === 403 && isTokenExpired(token);
};

/** Sign out and ask the person to sign in again. */
export const endSession = () => {
  if (ending || window.location.pathname === LOGIN_PATH) return;
  ending = true;
  clearSession();
  window.location.assign(`${LOGIN_PATH}?expired=1`);
};
