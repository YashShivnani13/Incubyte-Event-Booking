import { ValidationError } from '../domain/errors.ts';

export const MAX_TICKET_PRICE_PAISE = 100_000_000; // ₹10,00,000.00

/**
 * Parses a decimal INR string (e.g. "499.50") into an exact non-negative integer paise amount.
 * Avoids floating-point rounding drift by splitting integer and fractional digits directly.
 */
export function parseRupeesToPaise(input: string): number {
  const trimmed = input.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    throw new ValidationError('Ticket price must be a non-negative INR amount with at most 2 decimal places.');
  }

  const [wholePart = '0', fracPart = ''] = trimmed.split('.');
  const rupees = Number.parseInt(wholePart, 10);
  const paise = Number.parseInt(fracPart.padEnd(2, '0'), 10);
  const total = rupees * 100 + paise;

  if (!Number.isSafeInteger(total) || total < 0 || total > MAX_TICKET_PRICE_PAISE) {
    throw new ValidationError('Ticket price is out of supported bounds.');
  }

  return total;
}

export function formatPaiseToRupeesInput(paise: number): string {
  if (!Number.isSafeInteger(paise) || paise < 0) {
    return '0.00';
  }
  return (paise / 100).toFixed(2);
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatInrFromPaise(paise: number): string {
  if (!Number.isSafeInteger(paise) || paise < 0) {
    throw new ValidationError('Monetary amount in paise must be a non-negative safe integer.');
  }
  return inrFormatter.format(paise / 100);
}

export function calculateBookingTotalPaise(unitPricePaise: number, tickets: number): number {
  if (!Number.isSafeInteger(unitPricePaise) || unitPricePaise < 0) {
    throw new ValidationError('Unit ticket price must be a non-negative integer.');
  }
  if (!Number.isSafeInteger(tickets) || tickets < 1) {
    throw new ValidationError('Ticket count must be a whole number of at least 1.');
  }
  const total = unitPricePaise * tickets;
  if (!Number.isSafeInteger(total)) {
    throw new ValidationError('Booking total exceeds safe integer limits.');
  }
  return total;
}
