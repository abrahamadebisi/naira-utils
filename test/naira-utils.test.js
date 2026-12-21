import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  formatNaira,
  formatNairaCompact,
  parseNaira,
  toKobo,
  fromKobo,
  nairaInWords,
  splitAmount,
} from "../src/index.js";

describe("formatNaira", () => {
  test("formats with symbol, separators and two decimals by default", () => {
    assert.equal(formatNaira(1500.5), "₦1,500.50");
    assert.equal(formatNaira(0), "₦0.00");
    assert.equal(formatNaira(1), "₦1.00");
    assert.equal(formatNaira(1234567.89), "₦1,234,567.89");
    assert.equal(formatNaira(1000000), "₦1,000,000.00");
  });

  test("honours the decimals option", () => {
    assert.equal(formatNaira(1500.5, { decimals: 0 }), "₦1,501");
    assert.equal(formatNaira(1500.567, { decimals: 0 }), "₦1,501");
    assert.equal(formatNaira(1500, { decimals: 0 }), "₦1,500");
    assert.equal(formatNaira(1.5, { decimals: 4 }), "₦1.5000");
  });

  test("can hide the symbol", () => {
    assert.equal(formatNaira(1500.5, { symbol: false }), "1,500.50");
  });

  test("puts the minus sign before the symbol", () => {
    assert.equal(formatNaira(-1500.5), "-₦1,500.50");
    assert.equal(formatNaira(-0.01), "-₦0.01");
  });

  test("rejects invalid input", () => {
    assert.throws(() => formatNaira("1500"), TypeError);
    assert.throws(() => formatNaira(NaN), TypeError);
    assert.throws(() => formatNaira(Infinity), TypeError);
    assert.throws(() => formatNaira(10, { decimals: -1 }), RangeError);
    assert.throws(() => formatNaira(10, { decimals: 2.5 }), RangeError);
    assert.throws(() => formatNaira(10, { decimals: 11 }), RangeError);
    assert.throws(() => formatNaira(10, { symbol: "yes" }), TypeError);
  });
});

describe("formatNairaCompact", () => {
  test("uses k, m, bn and tn suffixes", () => {
    assert.equal(formatNairaCompact(1000), "₦1k");
    assert.equal(formatNairaCompact(1500), "₦1.5k");
    assert.equal(formatNairaCompact(250000), "₦250k");
    assert.equal(formatNairaCompact(1500000), "₦1.5m");
    assert.equal(formatNairaCompact(2300000000), "₦2.3bn");
    assert.equal(formatNairaCompact(1200000000000), "₦1.2tn");
  });

  test("renders amounts below one thousand in full", () => {
    assert.equal(formatNairaCompact(0), "₦0");
    assert.equal(formatNairaCompact(750), "₦750");
    assert.equal(formatNairaCompact(999.99), "₦999.99");
  });

  test("promotes values that round up to the next unit", () => {
    assert.equal(formatNairaCompact(999999), "₦1m");
    assert.equal(formatNairaCompact(999999999), "₦1bn");
  });

  test("handles negatives and rejects invalid input", () => {
    assert.equal(formatNairaCompact(-250000), "-₦250k");
    assert.throws(() => formatNairaCompact("250k"), TypeError);
    assert.throws(() => formatNairaCompact(NaN), TypeError);
  });
});

describe("parseNaira", () => {
  test("parses symbol, code and plain forms", () => {
    assert.equal(parseNaira("₦1,500.50"), 1500.5);
    assert.equal(parseNaira("NGN 1500"), 1500);
    assert.equal(parseNaira("ngn1,500"), 1500);
    assert.equal(parseNaira("1500"), 1500);
    assert.equal(parseNaira("1500 naira"), 1500);
    assert.equal(parseNaira("  ₦2,000  "), 2000);
    assert.equal(parseNaira("0.50"), 0.5);
  });

  test("parses compact suffixes", () => {
    assert.equal(parseNaira("1.5m"), 1500000);
    assert.equal(parseNaira("₦250k"), 250000);
    assert.equal(parseNaira("2.3bn"), 2300000000);
    assert.equal(parseNaira("NGN 1.2tn"), 1200000000000);
  });

  test("parses negatives", () => {
    assert.equal(parseNaira("-₦500"), -500);
    assert.equal(parseNaira("-1.5k"), -1500);
  });

  test("round-trips with formatNaira", () => {
    for (const amount of [0, 1, 99.99, 1500.5, 1234567.89]) {
      assert.equal(parseNaira(formatNaira(amount)), amount);
    }
  });

  test("throws on invalid input", () => {
    assert.throws(() => parseNaira(1500), TypeError);
    assert.throws(() => parseNaira(""), Error);
    assert.throws(() => parseNaira("   "), Error);
    assert.throws(() => parseNaira("abc"), Error);
    assert.throws(() => parseNaira("₦"), Error);
    assert.throws(() => parseNaira("1.2.3"), Error);
    assert.throws(() => parseNaira("12,34"), Error);
    assert.throws(() => parseNaira("1,50,0"), Error);
    assert.throws(() => parseNaira("1500 dollars"), Error);
    assert.throws(() => parseNaira("--500"), Error);
  });
});

describe("toKobo and fromKobo", () => {
  test("converts naira to whole kobo", () => {
    assert.equal(toKobo(0), 0);
    assert.equal(toKobo(1), 100);
    assert.equal(toKobo(19.99), 1999);
    assert.equal(toKobo(0.01), 1);
    assert.equal(toKobo(-2.5), -250);
  });

  test("rounds to the nearest kobo", () => {
    assert.equal(toKobo(10.004), 1000);
    assert.equal(toKobo(10.006), 1001);
    assert.equal(toKobo(0.1 + 0.2), 30);
  });

  test("converts whole kobo back to naira", () => {
    assert.equal(fromKobo(0), 0);
    assert.equal(fromKobo(1999), 19.99);
    assert.equal(fromKobo(-250), -2.5);
  });

  test("round-trips", () => {
    for (const amount of [0, 0.01, 19.99, 1500.5, 999999.99]) {
      assert.equal(fromKobo(toKobo(amount)), amount);
    }
  });

  test("rejects invalid input", () => {
    assert.throws(() => toKobo("19.99"), TypeError);
    assert.throws(() => toKobo(NaN), TypeError);
    assert.throws(() => fromKobo(19.5), TypeError);
    assert.throws(() => fromKobo("1999"), TypeError);
  });
});

describe("nairaInWords", () => {
  test("spells zero, one and small amounts", () => {
    assert.equal(nairaInWords(0), "Zero naira only");
    assert.equal(nairaInWords(1), "One naira only");
    assert.equal(nairaInWords(19), "Nineteen naira only");
    assert.equal(nairaInWords(42), "Forty-two naira only");
    assert.equal(nairaInWords(99), "Ninety-nine naira only");
  });

  test("spells hundreds with cheque-style 'and'", () => {
    assert.equal(nairaInWords(100), "One hundred naira only");
    assert.equal(nairaInWords(101), "One hundred and one naira only");
    assert.equal(nairaInWords(250), "Two hundred and fifty naira only");
  });

  test("spells thousands, millions and billions", () => {
    assert.equal(nairaInWords(1000), "One thousand naira only");
    assert.equal(nairaInWords(1001), "One thousand and one naira only");
    assert.equal(
      nairaInWords(1250),
      "One thousand, two hundred and fifty naira only",
    );
    assert.equal(nairaInWords(1000000), "One million naira only");
    assert.equal(nairaInWords(1000001), "One million and one naira only");
    assert.equal(
      nairaInWords(2500000),
      "Two million, five hundred thousand naira only",
    );
    assert.equal(
      nairaInWords(1234567890),
      "One billion, two hundred and thirty-four million, five hundred " +
        "and sixty-seven thousand, eight hundred and ninety naira only",
    );
  });

  test("spells kobo, including kobo-only amounts", () => {
    assert.equal(nairaInWords(0.5), "Fifty kobo only");
    assert.equal(nairaInWords(0.01), "One kobo only");
    assert.equal(nairaInWords(1.01), "One naira, one kobo only");
    assert.equal(
      nairaInWords(1250.5),
      "One thousand, two hundred and fifty naira, fifty kobo only",
    );
  });

  test("rounds to the nearest kobo before spelling", () => {
    assert.equal(nairaInWords(10.004), "Ten naira only");
    assert.equal(nairaInWords(10.006), "Ten naira, one kobo only");
  });

  test("rejects negatives, oversized and invalid amounts", () => {
    assert.throws(() => nairaInWords(-1), RangeError);
    assert.throws(() => nairaInWords(1e12), RangeError);
    assert.throws(() => nairaInWords("100"), TypeError);
    assert.throws(() => nairaInWords(NaN), TypeError);
  });
});

describe("splitAmount", () => {
  test("splits evenly when it divides cleanly", () => {
    assert.deepEqual(splitAmount(300, 3), [100, 100, 100]);
    assert.deepEqual(splitAmount(100, 1), [100]);
    assert.deepEqual(splitAmount(0, 3), [0, 0, 0]);
  });

  test("shares leftover kobo one each to the first people", () => {
    assert.deepEqual(splitAmount(100, 3), [33.34, 33.33, 33.33]);
    assert.deepEqual(splitAmount(10, 3), [3.34, 3.33, 3.33]);
    assert.deepEqual(splitAmount(0.05, 2), [0.03, 0.02]);
  });

  test("parts always sum exactly to the total, in kobo", () => {
    for (const [total, people] of [
      [100, 3],
      [999.99, 7],
      [1, 6],
      [12345.67, 11],
    ]) {
      const parts = splitAmount(total, people);
      assert.equal(parts.length, people);
      const sumInKobo = parts.reduce((sum, part) => sum + toKobo(part), 0);
      assert.equal(sumInKobo, toKobo(total));
    }
  });

  test("rejects invalid input", () => {
    assert.throws(() => splitAmount(-100, 3), RangeError);
    assert.throws(() => splitAmount(100, 0), RangeError);
    assert.throws(() => splitAmount(100, 2.5), RangeError);
    assert.throws(() => splitAmount("100", 3), TypeError);
  });
});
