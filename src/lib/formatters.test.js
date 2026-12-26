import { formatFCFA, formatRoomType } from './formatters';

test('amounts have one format, with spaces that never cut a line', () => {
  expect(formatFCFA(1250000)).toBe('1\u00a0250\u00a0000\u00a0FCFA');
  expect(formatFCFA(null)).toBe('0\u00a0FCFA');
});

test('the usual types have the name of the website, the others keep theirs', () => {
  expect(['STANDARD SINGLE ', 'Deluxe Room', 'Deluxe Twin', 'Suite ', null].map(formatRoomType))
    .toEqual(['Chambre Standard', 'Chambre Deluxe', 'Deluxe Twin', 'Suite', '—']);
});
