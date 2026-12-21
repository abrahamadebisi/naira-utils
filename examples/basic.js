import {
  formatNaira,
  formatNairaCompact,
  parseNaira,
  toKobo,
  fromKobo,
  nairaInWords,
  splitAmount,
} from "../src/index.js";

// Formatting a price for a shop page
console.log(formatNaira(1500.5)); // ₦1,500.50
console.log(formatNaira(250000, { decimals: 0 })); // ₦250,000

// Compact figures for dashboards and headlines
console.log(formatNairaCompact(1500000)); // ₦1.5m
console.log(formatNairaCompact(250000)); // ₦250k

// Reading amounts people type into a form
console.log(parseNaira("₦1,500.50")); // 1500.5
console.log(parseNaira("1.5m")); // 1500000

// Whole-kobo maths for ledgers and payment APIs
console.log(toKobo(19.99)); // 1999
console.log(fromKobo(1999)); // 19.99

// Amount in words for an invoice or cheque
console.log(nairaInWords(1250.5));
// One thousand, two hundred and fifty naira, fifty kobo only

// Splitting a bill between three people
console.log(splitAmount(100, 3)); // [ 33.34, 33.33, 33.33 ]
