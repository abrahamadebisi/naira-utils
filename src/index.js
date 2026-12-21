/**
 * naira-utils
 *
 * Format, parse and spell Nigerian naira amounts.
 * Zero dependencies. Works in Node.js 18+ and modern browsers.
 */

const NAIRA_SIGN = "\u20A6"; // ₦

function assertFiniteNumber(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number`);
  }
}

function groupThousands(integerPart) {
  return integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * Format an amount in naira.
 *
 * @param {number} amount Amount in naira, for example 1500.5.
 * @param {{ decimals?: number, symbol?: boolean }} [options]
 *   decimals: decimal places to show (default 2, from 0 to 10).
 *   symbol: show the ₦ sign (default true).
 * @returns {string} For example "₦1,500.50". Negatives render as "-₦1,500.50".
 */
export function formatNaira(amount, options = {}) {
  assertFiniteNumber(amount, "amount");
  if (options === null || typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError("options must be an object");
  }
  const decimals = options.decimals === undefined ? 2 : options.decimals;
  const symbol = options.symbol === undefined ? true : options.symbol;
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 10) {
    throw new RangeError("options.decimals must be an integer from 0 to 10");
  }
  if (typeof symbol !== "boolean") {
    throw new TypeError("options.symbol must be a boolean");
  }

  const sign = amount < 0 ? "-" : "";
  const fixed = Math.abs(amount).toFixed(decimals);
  const [integerPart, fractionPart] = fixed.split(".");
  const grouped = groupThousands(integerPart);
  const body = fractionPart === undefined ? grouped : `${grouped}.${fractionPart}`;
  return `${sign}${symbol ? NAIRA_SIGN : ""}${body}`;
}

const COMPACT_UNITS = [
  { value: 1e12, suffix: "tn" },
  { value: 1e9, suffix: "bn" },
  { value: 1e6, suffix: "m" },
  { value: 1e3, suffix: "k" },
];

function trimOneDecimal(value) {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/**
 * Format an amount compactly, the way prices are often written in Nigeria.
 *
 * @param {number} amount Amount in naira.
 * @returns {string} For example "₦250k", "₦1.5m" or "₦2.3bn".
 *   Amounts below one thousand render in full, for example "₦750".
 */
export function formatNairaCompact(amount) {
  assertFiniteNumber(amount, "amount");
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);

  if (abs < 1000) {
    // Keep kobo when present, drop a trailing ".00".
    const body = Number.isInteger(abs)
      ? groupThousands(String(abs))
      : formatNaira(abs, { symbol: false });
    return `${sign}${NAIRA_SIGN}${body}`;
  }

  for (let i = 0; i < COMPACT_UNITS.length; i += 1) {
    const unit = COMPACT_UNITS[i];
    if (abs >= unit.value) {
      const scaled = abs / unit.value;
      // Promote values that round up to the next unit, so 999,999
      // renders as "₦1m" instead of "₦1000k".
      if (Math.round(scaled * 10) / 10 >= 1000 && i > 0) {
        const bigger = COMPACT_UNITS[i - 1];
        return `${sign}${NAIRA_SIGN}${trimOneDecimal(abs / bigger.value)}${bigger.suffix}`;
      }
      return `${sign}${NAIRA_SIGN}${trimOneDecimal(scaled)}${unit.suffix}`;
    }
  }
  // Unreachable: abs >= 1000 always matches the "k" unit.
  return `${sign}${NAIRA_SIGN}${groupThousands(String(Math.round(abs)))}`;
}

const PARSE_SUFFIXES = {
  k: 1e3,
  m: 1e6,
  b: 1e9,
  bn: 1e9,
  t: 1e12,
  tn: 1e12,
};

/**
 * Parse a naira amount written as text into a number of naira.
 *
 * Accepted forms include "₦1,500.50", "NGN 1500", "1500", "1500 naira",
 * "1.5m", "250k", "2.3bn" and negatives such as "-₦500".
 * The result is rounded to the nearest kobo (two decimal places).
 *
 * @param {string} input The text to parse.
 * @returns {number} The amount in naira.
 * @throws {TypeError} If input is not a string.
 * @throws {Error} If the text is not a recognisable naira amount.
 */
export function parseNaira(input) {
  if (typeof input !== "string") {
    throw new TypeError("input must be a string");
  }
  let text = input.trim().toLowerCase();
  if (text === "") {
    throw new Error("Cannot parse an empty string as a naira amount");
  }

  let sign = 1;
  if (text.startsWith("-") || text.startsWith("+")) {
    sign = text.startsWith("-") ? -1 : 1;
    text = text.slice(1).trim();
  }

  // Optional currency markers at either end.
  text = text.replace(/^(?:₦|ngn|naira)\s*/, "");
  text = text.replace(/\s*(?:₦|ngn|naira)$/, "");

  let multiplier = 1;
  const suffixMatch = text.match(/(bn|tn|k|m|b|t)$/);
  if (suffixMatch) {
    multiplier = PARSE_SUFFIXES[suffixMatch[1]];
    text = text.slice(0, -suffixMatch[1].length).trim();
  }

  // A plain number, with optional thousands separators in valid places.
  if (!/^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/.test(text)) {
    throw new Error(`Cannot parse "${input}" as a naira amount`);
  }

  const value = sign * Number(text.replace(/,/g, "")) * multiplier;
  if (!Number.isFinite(value)) {
    throw new Error(`Cannot parse "${input}" as a naira amount`);
  }
  // Round to the nearest kobo so "2.3bn" does not carry float dust.
  return Math.round(value * 100) / 100;
}

/**
 * Convert naira to kobo as a whole number.
 *
 * The amount is rounded to the nearest kobo, so toKobo(10.006) is 1001
 * and toKobo(10.004) is 1000. Working in whole kobo keeps money maths
 * free of floating point drift.
 *
 * @param {number} naira Amount in naira.
 * @returns {number} Whole kobo, for example toKobo(19.99) is 1999.
 */
export function toKobo(naira) {
  assertFiniteNumber(naira, "naira");
  const sign = naira < 0 ? -1 : 1;
  return sign * Math.round(Math.abs(naira) * 100);
}

/**
 * Convert whole kobo back to naira.
 *
 * @param {number} kobo Whole kobo. Must be an integer.
 * @returns {number} The amount in naira, for example fromKobo(1999) is 19.99.
 */
export function fromKobo(kobo) {
  assertFiniteNumber(kobo, "kobo");
  if (!Number.isInteger(kobo)) {
    throw new TypeError("kobo must be a whole number");
  }
  return kobo / 100;
}

const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight",
  "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen",
  "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = [
  "", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy",
  "eighty", "ninety",
];
const SCALES = [
  { value: 1e9, name: "billion" },
  { value: 1e6, name: "million" },
  { value: 1e3, name: "thousand" },
];

function wordsBelowHundred(n) {
  if (n < 20) return ONES[n];
  const tens = TENS[Math.floor(n / 10)];
  const rest = n % 10;
  return rest === 0 ? tens : `${tens}-${ONES[rest]}`;
}

function wordsBelowThousand(n) {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (hundreds === 0) return wordsBelowHundred(rest);
  const head = `${ONES[hundreds]} hundred`;
  return rest === 0 ? head : `${head} and ${wordsBelowHundred(rest)}`;
}

function wholeNumberInWords(n) {
  if (n === 0) return "zero";
  const parts = [];
  let remaining = n;
  for (const scale of SCALES) {
    const count = Math.floor(remaining / scale.value);
    if (count > 0) {
      parts.push({ text: `${wordsBelowThousand(count)} ${scale.name}`, value: count * scale.value });
      remaining -= count * scale.value;
    }
  }
  if (remaining > 0) {
    parts.push({ text: wordsBelowThousand(remaining), value: remaining });
  }
  if (parts.length === 1) return parts[0].text;
  const last = parts[parts.length - 1];
  // Cheque style: "one thousand and one", but
  // "one thousand, two hundred and fifty".
  if (last.value < 100) {
    return `${parts.slice(0, -1).map((p) => p.text).join(", ")} and ${last.text}`;
  }
  return parts.map((p) => p.text).join(", ");
}

const MAX_WORDS_AMOUNT = 999_999_999_999.99;

/**
 * Spell an amount out in words, cheque and invoice style.
 *
 * The amount is rounded to the nearest kobo first.
 *
 * @param {number} amount Amount in naira, from 0 to 999,999,999,999.99.
 * @returns {string} For example nairaInWords(1250.5) returns
 *   "One thousand, two hundred and fifty naira, fifty kobo only".
 *   Kobo-only amounts read "Fifty kobo only" and zero reads
 *   "Zero naira only".
 */
export function nairaInWords(amount) {
  assertFiniteNumber(amount, "amount");
  if (amount < 0) {
    throw new RangeError("amount must not be negative");
  }
  if (amount > MAX_WORDS_AMOUNT) {
    throw new RangeError("amount is too large to spell out (maximum 999,999,999,999.99)");
  }

  const totalKobo = toKobo(amount);
  const naira = Math.floor(totalKobo / 100);
  const kobo = totalKobo % 100;

  let phrase;
  if (naira === 0 && kobo === 0) {
    phrase = "zero naira";
  } else if (naira === 0) {
    phrase = `${wholeNumberInWords(kobo)} kobo`;
  } else if (kobo === 0) {
    phrase = `${wholeNumberInWords(naira)} naira`;
  } else {
    phrase = `${wholeNumberInWords(naira)} naira, ${wholeNumberInWords(kobo)} kobo`;
  }
  return `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)} only`;
}

/**
 * Split a total fairly between people, down to the last kobo.
 *
 * The split is worked out in whole kobo, so the parts always sum
 * exactly to the total. Leftover kobo go one each to the first people
 * in the list, so nobody is short by more than one kobo.
 *
 * @param {number} total Total amount in naira. Must not be negative.
 * @param {number} people Number of people. Must be a positive integer.
 * @returns {number[]} One amount in naira per person, for example
 *   splitAmount(100, 3) returns [33.34, 33.33, 33.33].
 */
export function splitAmount(total, people) {
  assertFiniteNumber(total, "total");
  if (total < 0) {
    throw new RangeError("total must not be negative");
  }
  if (!Number.isInteger(people) || people < 1) {
    throw new RangeError("people must be a positive integer");
  }
  const totalKobo = toKobo(total);
  const base = Math.floor(totalKobo / people);
  const leftover = totalKobo - base * people;
  return Array.from({ length: people }, (_, i) =>
    fromKobo(base + (i < leftover ? 1 : 0)),
  );
}
