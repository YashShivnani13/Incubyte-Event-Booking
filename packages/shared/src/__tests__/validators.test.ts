import { describe, expect, it } from 'vitest';
import {
  formatInrFromPaise,
  parseRupeesToPaise,
  normalizeEventCode,
  validateTicketCount,
  validateSeatAddition,
  validateCreateEventInput,
  encodeCursor,
  decodeCursor,
} from '../index.ts';

describe('Shared Domain Money & Validation Helpers (TDD)', () => {
  describe('INR Paise Money Arithmetic', () => {
    it('converts rupee strings accurately into integer paise without floating point drift', () => {
      expect(parseRupeesToPaise('19.99')).toBe(1999);
      expect(parseRupeesToPaise('499')).toBe(49900);
      expect(parseRupeesToPaise('0')).toBe(0);
      expect(parseRupeesToPaise('1250.5')).toBe(125050);
    });

    it('rejects negative, NaN, or >2 decimal rupee inputs', () => {
      expect(() => parseRupeesToPaise('-10')).toThrow();
      expect(() => parseRupeesToPaise('10.123')).toThrow();
      expect(() => parseRupeesToPaise('abc')).toThrow();
    });

    it('formats integer paise into INR currency display', () => {
      expect(formatInrFromPaise(49900)).toBe('₹499.00');
      expect(formatInrFromPaise(0)).toBe('₹0.00');
      expect(formatInrFromPaise(150050)).toBe('₹1,500.50');
    });
  });

  describe('Event Code & Ticket/Seat Validators', () => {
    it('normalizes valid event codes to uppercase and rejects invalid formats', () => {
      expect(normalizeEventCode('  mum-live-2026  ')).toBe('MUM-LIVE-2026');
      expect(() => normalizeEventCode('a')).toThrow();
      expect(() => normalizeEventCode('BAD CODE!')).toThrow();
    });

    it('validates whole integer ticket counts against available seats', () => {
      expect(validateTicketCount(2, 10)).toBe(2);
      expect(() => validateTicketCount(0, 10)).toThrow();
      expect(() => validateTicketCount(-1, 10)).toThrow();
      expect(() => validateTicketCount(1.5, 10)).toThrow();
      expect(() => validateTicketCount(11, 10)).toThrow();
    });

    it('validates whole positive seat additions', () => {
      expect(validateSeatAddition(50)).toBe(50);
      expect(() => validateSeatAddition(0)).toThrow();
      expect(() => validateSeatAddition(-5)).toThrow();
      expect(() => validateSeatAddition(2.5)).toThrow();
    });

    it('validates complete CreateEventInput payloads', () => {
      const future = new Date(Date.now() + 86_400_000);
      const valid = validateCreateEventInput({
        eventCode: 'conf-26',
        name: 'Cloud Summit India',
        venue: 'BIEC, Bengaluru',
        category: 'conference',
        description: 'Annual architecture conference.',
        dateTime: future,
        ticketPricePaise: 249900,
        totalSeats: 150,
      });
      expect(valid.eventCode).toBe('CONF-26');
      expect(valid.ticketPricePaise).toBe(249900);

      expect(() =>
        validateCreateEventInput({
          eventCode: 'CONF-26',
          name: 'A',
          venue: 'Venue',
          category: 'conference',
          description: '',
          dateTime: future,
          ticketPricePaise: 1000,
          totalSeats: 10,
        }),
      ).toThrow();

      expect(() =>
        validateCreateEventInput({
          eventCode: 'CONF-27',
          name: 'Free Summit',
          venue: 'Venue',
          category: 'conference',
          description: '',
          dateTime: future,
          ticketPricePaise: 0,
          totalSeats: 10,
        }),
      ).toThrow();

      expect(() =>
        validateCreateEventInput({
          eventCode: 'CONF-28',
          name: 'Past Summit',
          venue: 'Venue',
          category: 'conference',
          description: '',
          dateTime: new Date(Date.now() - 60_000),
          ticketPricePaise: 1000,
          totalSeats: 10,
        }),
      ).toThrow();

      expect(() =>
        validateCreateEventInput({
          eventCode: 'CONF-29',
          name: 'Bad Image Summit',
          venue: 'Venue',
          category: 'conference',
          description: '',
          dateTime: future,
          ticketPricePaise: 1000,
          totalSeats: 10,
          imageUrl: 'javascript:alert(1)',
        }),
      ).toThrow();
    });
  });

  describe('Pagination Cursor Encoding', () => {
    it('round-trips event cursors cleanly', () => {
      const encoded = encodeCursor({ dateTimeMs: 1790000000000, id: 'evt_123' });
      expect(decodeCursor(encoded)).toEqual({ dateTimeMs: 1790000000000, id: 'evt_123' });
      expect(decodeCursor('not-valid-base64')).toBeNull();
    });
  });
});
