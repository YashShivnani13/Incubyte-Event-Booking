// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  ValidationError,
  buildGoogleMapsUrl,
  formatInr,
  normalizeEventCode,
  rupeesToPaise,
  validateEventInput,
  validateTicketCount,
} from '../../shared/index.ts';

describe('Shared Validators & Formatters (TDD)', () => {
  it('normalizes valid event codes to uppercase and rejects invalid symbols', () => {
    expect(normalizeEventCode('  mum-2026  ')).toBe('MUM-2026');
    expect(() => normalizeEventCode('a')).toThrow(ValidationError);
    expect(() => normalizeEventCode('bad code!')).toThrow(ValidationError);
  });

  it('converts INR rupee prices accurately into integer paise', () => {
    expect(rupeesToPaise(499)).toBe(49900);
    expect(rupeesToPaise(1299.5)).toBe(129950);
    expect(rupeesToPaise(0)).toBe(0);
    expect(() => rupeesToPaise(-10)).toThrow(ValidationError);
    expect(() => rupeesToPaise(Number.NaN)).toThrow(ValidationError);
  });

  it('validates whole-number ticket counts against available capacity', () => {
    expect(validateTicketCount(3, 10)).toBe(3);
    expect(() => validateTicketCount(0, 10)).toThrow(ValidationError);
    expect(() => validateTicketCount(-2, 10)).toThrow(ValidationError);
    expect(() => validateTicketCount(1.5, 10)).toThrow(ValidationError);
    expect(() => validateTicketCount(11, 10)).toThrow(ValidationError);
  });

  it('validates event input fields cleanly', () => {
    const futureIso = new Date(Date.now() + 86_400_000 * 5).toISOString();
    const valid = validateEventInput({
      eventCode: 'conf-01',
      title: 'Frontend Summit India',
      venue: 'Bengaluru Convention Hall',
      category: 'conference',
      description: 'Annual architecture and engineering conference.',
      dateTimeIso: futureIso,
      ticketPricePaise: 199900,
      totalSeats: 150,
    });
    expect(valid.eventCode).toBe('CONF-01');
    expect(valid.totalSeats).toBe(150);

    expect(() =>
      validateEventInput({
        eventCode: 'CONF-01',
        title: 'X',
        venue: 'Hall',
        category: 'conference',
        description: 'Valid description.',
        dateTimeIso: futureIso,
        ticketPricePaise: 1000,
        totalSeats: 10,
      }),
    ).toThrow(ValidationError);
  });

  it('formats INR paise amounts cleanly', () => {
    expect(formatInr(149900)).toBe('₹1,499');
    expect(formatInr(149950)).toBe('₹1,499.50');
    expect(formatInr(0)).toBe('₹0');
  });

  it('builds encoded Google Maps search URLs for event venues', () => {
    expect(buildGoogleMapsUrl(' Jio World Garden, Mumbai ')).toBe(
      'https://www.google.com/maps/search/?api=1&query=Jio%20World%20Garden%2C%20Mumbai',
    );
  });
});

