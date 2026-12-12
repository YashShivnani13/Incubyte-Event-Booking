// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  ValidationError,
  buildGoogleMapsUrl,
  calculateEventTierBill,
  formatInr,
  normalizeEventCode,
  parseEntryQrPayload,
  rupeesToPaise,
  validateEventInput,
  validateGoogleMapsUrl,
  validateTicketCount,
  validateTicketTiers,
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

  it('validates event input fields cleanly including Google Maps links and custom ticket tiers', () => {
    const futureIso = new Date(Date.now() + 86_400_000 * 5).toISOString();
    const valid = validateEventInput({
      eventCode: 'conf-01',
      title: 'Frontend Summit India',
      venue: 'Bengaluru Convention Hall',
      googleMapsUrl: 'https://maps.app.goo.gl/xyz123',
      category: 'conference',
      description: 'Annual architecture and engineering conference.',
      dateTimeIso: futureIso,
      ticketPricePaise: 199900,
      ticketTiers: [
        { id: 'early', name: 'Early Bird', pricePaise: 149900, description: 'Limited early access' },
        { id: 'exec', name: 'Executive', pricePaise: 399900 },
      ],
      totalSeats: 150,
    });
    expect(valid.eventCode).toBe('CONF-01');
    expect(valid.googleMapsUrl).toBe('https://maps.app.goo.gl/xyz123');
    expect(valid.ticketPricePaise).toBe(149900);
    expect(valid.ticketTiers).toHaveLength(2);

    expect(() => validateGoogleMapsUrl('javascript:alert(1)')).toThrow(ValidationError);
    expect(() => validateTicketTiers([], 1000)).toThrow(ValidationError);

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

  it('calculates custom tier bills and rejects unknown tiers on custom-tier events', () => {
    const bill = calculateEventTierBill(
      {
        ticketPricePaise: 80000,
        ticketTiers: [
          { id: 'fan-pit', name: 'Fan Pit', pricePaise: 80000 },
          { id: 'vip-deck', name: 'VIP Deck', pricePaise: 250000 },
        ],
      },
      'vip-deck',
      3,
    );
    expect(bill.tierName).toBe('VIP Deck');
    expect(bill.unitPricePaise).toBe(250000);
    expect(bill.totalPricePaise).toBe(750000);

    expect(() =>
      calculateEventTierBill(
        {
          ticketPricePaise: 80000,
          ticketTiers: [{ id: 'fan-pit', name: 'Fan Pit', pricePaise: 80000 }],
        },
        'unknown-tier',
        1,
      ),
    ).toThrow(ValidationError);
  });

  it('formats INR paise amounts cleanly', () => {
    expect(formatInr(149900)).toBe('₹1,499');
    expect(formatInr(149950)).toBe('₹1,499.50');
    expect(formatInr(0)).toBe('₹0');
  });

  it('prefers custom Google Maps URLs and falls back to venue search URLs', () => {
    expect(buildGoogleMapsUrl(' Jio World Garden, Mumbai ')).toBe(
      'https://www.google.com/maps/search/?api=1&query=Jio%20World%20Garden%2C%20Mumbai',
    );
    expect(buildGoogleMapsUrl('Jio World Garden, Mumbai', 'https://maps.google.com/?q=19.06,72.86')).toBe(
      'https://maps.google.com/?q=19.06,72.86',
    );
  });

  it('parses Entry QR payloads, booking IDs, and Pass IDs accurately', () => {
    expect(
      parseEntryQrPayload('STAGEPASS|bkg_12345678|MUM-2026|VIP|TIX:2|rohan@example.com'),
    ).toEqual({
      kind: 'qr',
      bookingId: 'bkg_12345678',
      eventCode: 'MUM-2026',
      tierCode: 'VIP',
      email: 'rohan@example.com',
    });
    expect(parseEntryQrPayload('PASS-1234ABCD')).toEqual({
      kind: 'pass_code',
      shortId: '1234abcd',
    });
    expect(parseEntryQrPayload('bkg_abc-123')).toEqual({
      kind: 'booking_id',
      bookingId: 'bkg_abc-123',
    });
    expect(parseEntryQrPayload('random-invalid')).toEqual({ kind: 'invalid' });
  });
});

