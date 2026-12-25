import { isTokenExpired, isSessionOver } from './session';

const token = (claims) => `x.${btoa(JSON.stringify(claims))}.y`;
const seconds = (offset) => Math.floor(Date.now() / 1000) + offset;

afterEach(() => localStorage.clear());

test('a token is expired after its end time, or when unreadable', () => {
  expect(isTokenExpired(token({ exp: seconds(-10) }))).toBe(true);
  expect(isTokenExpired(token({ exp: seconds(60) }))).toBe(false);
  expect(isTokenExpired('nonsense')).toBe(true);
});

test('401 ends the session, except on the sign-in page itself', () => {
  expect(isSessionOver(401, '/api/admin/dashboard/stats')).toBe(false); // nobody signed in
  localStorage.setItem('token', token({ exp: seconds(60) }));
  expect(isSessionOver(401, '/api/admin/dashboard/stats')).toBe(true);
  expect(isSessionOver(401, '/api/auth/login')).toBe(false);
});

test('403 ends the session only when the token has expired', () => {
  localStorage.setItem('token', token({ exp: seconds(60) }));
  expect(isSessionOver(403, '/api/admin/x')).toBe(false);
  localStorage.setItem('token', token({ exp: seconds(-60) }));
  expect(isSessionOver(403, '/api/admin/x')).toBe(true);
});

test('server errors do not end the session', () => {
  expect(isSessionOver(500, '/api/admin/x')).toBe(false);
  expect(isSessionOver(undefined, '/api/admin/x')).toBe(false);
});
