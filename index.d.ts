export interface FormatNairaOptions {
  /** Decimal places to show. Default 2, from 0 to 10. */
  decimals?: number;
  /** Show the ₦ sign. Default true. */
  symbol?: boolean;
}

/**
 * Format an amount in naira, for example "₦1,500.50".
 * Negatives render as "-₦1,500.50".
 */
export function formatNaira(amount: number, options?: FormatNairaOptions): string;

/**
 * Format an amount compactly, for example "₦250k", "₦1.5m" or "₦2.3bn".
 * Amounts below one thousand render in full, for example "₦750".
 */
export function formatNairaCompact(amount: number): string;

/**
 * Parse a naira amount written as text into a number of naira.
 * Accepts forms such as "₦1,500.50", "NGN 1500", "1500 naira",
 * "1.5m", "250k" and "2.3bn". Throws on anything it cannot read.
 */
export function parseNaira(input: string): number;

/**
 * Convert naira to whole kobo, rounded to the nearest kobo.
 * For example toKobo(19.99) is 1999.
 */
export function toKobo(naira: number): number;

/**
 * Convert whole kobo back to naira.
 * For example fromKobo(1999) is 19.99. Throws if kobo is not an integer.
 */
export function fromKobo(kobo: number): number;

/**
 * Spell an amount out in words, cheque and invoice style.
 * For example nairaInWords(1250.5) returns
 * "One thousand, two hundred and fifty naira, fifty kobo only".
 * Supports amounts from 0 to 999,999,999,999.99.
 */
export function nairaInWords(amount: number): string;

/**
 * Split a total fairly between people, down to the last kobo.
 * The parts always sum exactly to the total.
 * For example splitAmount(100, 3) returns [33.34, 33.33, 33.33].
 */
export function splitAmount(total: number, people: number): number[];
