# naira-utils

Format, parse and spell Nigerian naira amounts in JavaScript. Zero dependencies, plain ES modules, with TypeScript declarations included.

[![Test](https://github.com/abrahamadebisi/naira-utils/actions/workflows/test.yml/badge.svg)](https://github.com/abrahamadebisi/naira-utils/actions/workflows/test.yml)

## Why this exists

Nigerian fintech apps, online shops, invoicing tools and SME software all end up writing the same naira code: adding the ₦ sign and thousands separators, reading amounts customers type into forms, converting to kobo for payment APIs, and spelling amounts out in words for invoices and cheques. This library does that small job once, carefully, with tests, so you do not have to rewrite it in every project.

## Install

```bash
npm install github:abrahamadebisi/naira-utils
```

Requires Node.js 18 or newer. It also works in modern browsers, since it is plain JavaScript with no dependencies.

## Usage

```js
import {
  formatNaira,
  formatNairaCompact,
  parseNaira,
  toKobo,
  fromKobo,
  nairaInWords,
  splitAmount,
} from "naira-utils";

formatNaira(1500.5); // "₦1,500.50"
formatNaira(250000, { decimals: 0 }); // "₦250,000"
formatNaira(-1500.5); // "-₦1,500.50"

formatNairaCompact(250000); // "₦250k"
formatNairaCompact(1500000); // "₦1.5m"
formatNairaCompact(2300000000); // "₦2.3bn"

parseNaira("₦1,500.50"); // 1500.5
parseNaira("NGN 1500"); // 1500
parseNaira("1.5m"); // 1500000

toKobo(19.99); // 1999
fromKobo(1999); // 19.99

nairaInWords(1250.5);
// "One thousand, two hundred and fifty naira, fifty kobo only"
nairaInWords(0.5); // "Fifty kobo only"

splitAmount(100, 3); // [33.34, 33.33, 33.33]
```

A runnable version of these examples is in [examples/basic.js](examples/basic.js). Run it with `npm run example`.

## API

| Function | What it does |
| --- | --- |
| `formatNaira(amount, options?)` | Formats with the ₦ sign and thousands separators. Options: `decimals` (default 2, from 0 to 10) and `symbol` (default `true`). Negatives render as `-₦1,500.50`. |
| `formatNairaCompact(amount)` | Short form for dashboards and headlines: `₦250k`, `₦1.5m`, `₦2.3bn`, `₦1.2tn`. Amounts below one thousand render in full. |
| `parseNaira(input)` | Reads text such as `₦1,500.50`, `NGN 1500`, `1500 naira`, `250k`, `1.5m` or `2.3bn` into a number of naira, rounded to the nearest kobo. Throws on anything it cannot read. |
| `toKobo(naira)` | Converts naira to whole kobo, rounded to the nearest kobo. Use whole kobo for ledger and payment maths so floating point drift never creeps in. |
| `fromKobo(kobo)` | Converts whole kobo back to naira. Throws if the kobo value is not an integer. |
| `nairaInWords(amount)` | Spells an amount out cheque and invoice style, from 0 to 999,999,999,999.99. Kobo-only amounts read like `Fifty kobo only`. |
| `splitAmount(total, people)` | Splits a total fairly between people in whole kobo, so the parts always sum exactly to the total. Leftover kobo go one each to the first people. |

Every function validates its input and throws a `TypeError` or `RangeError` on bad values instead of returning a silent wrong answer.

## TypeScript

Type declarations ship with the package, so imports are typed with no extra install:

```ts
import { formatNaira, type FormatNairaOptions } from "naira-utils";

const options: FormatNairaOptions = { decimals: 0 };
formatNaira(250000, options); // "₦250,000"
```

## Development

```bash
npm test        # runs the test suite with the built-in Node test runner
npm run example # runs examples/basic.js
```

There is nothing to install first. The library and its tests use only Node.js itself.

## License

MIT. See [LICENSE](LICENSE).

Built by [Abraham Adebisi](https://github.com/abrahamadebisi), founder of TurnetFinance.
