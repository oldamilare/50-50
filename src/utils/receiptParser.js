// Turns receipt text into items, extras and a total. Works on scanned text
// (pieces with positions) and on text the user pastes in.

const NUM = String.raw`(?:\d{1,3}(?:\s?[.,]\s?\d{3})+(?:[.,]\s?\d{1,2})?|\d{1,3}\s000|\d+(?:[.,]\d{1,2})?)`;
const CUR = String.raw`(?:₦|NGN|=N=|[N#$£€])`;
const MONEY = String.raw`[-–(]?\s?${CUR}?\s?-?\s?${NUM}k?\s?(?:\)|-(?!\S))?`;
const TRAILING_MONEY = new RegExp(String.raw`(?:^|[\s:.=x×*@-])(${MONEY})(?:\s?[A-Z*])?\s*$`, 'i');

export const parseAmount = (raw) => {
  const negative = /[-–(]/.test(raw);
  const thousands = /k\s*\)?$/i.test(raw.trim());
  let digits = raw.replace(/[^\d.,]/g, '');
  const last = Math.max(digits.lastIndexOf('.'), digits.lastIndexOf(','));
  // One or two digits after the last mark means kobo; three means thousands.
  if (last >= 0 && digits.length - last - 1 <= 2) {
    digits = `${digits.slice(0, last).replace(/[.,]/g, '')}.${digits.slice(last + 1)}`;
  } else {
    digits = digits.replace(/[.,]/g, '');
  }
  const value = parseFloat(digits) * (thousands ? 1000 : 1);
  return Number.isFinite(value) ? (negative ? -value : value) : null;
};

const looksLikeMoney = (raw) => /[₦#$£€=]|NGN|N\s?\d|\d[.,]\s?\d|\dk/i.test(raw) || raw.replace(/\D/g, '').length >= 3;

// The scanner has no ₦ in its alphabet, so it prints # or some other symbol.
// Specks and "at" signs stuck to a price are dropped.
const fixNaira = (line) => line
  .replace(/(^|\s)[•·.*]+\s?(?=\d)/g, '$1')
  .replace(/(^|[^\d\s]\s+)@\s?(?=\d)/g, '$1')
  .replace(/(^|\s)[^\x20-\x7E₦£€–×]\s?(?=\d)/g, '$1₦');

// 230,O0O and 13B.000: letters the scanner mixed into the last number.
const DIGIT_FOR = { O: '0', o: '0', D: '0', Q: '0', B: '8', l: '1', I: '1', S: '5', Z: '2', u: '0', U: '0' };
const fixDigits = (line) => line.replace(/(?<![A-Za-z])[\dOoDQBlISZuU]{1,3}(?:[.,][\dOoDQBlISZuU]{3})+(?:[.,][\dOoDQBlISZuU]{2})?(?=\s*$)/, (n) => (
  /\d/.test(n) ? n.replace(/[A-Za-z]/g, (c) => DIGIT_FOR[c]) : n
));

// Take the money value off the end of a line.
const takeMoney = (line) => {
  const match = line.match(TRAILING_MONEY);
  if (!match || !looksLikeMoney(match[1])) return null;
  const start = match.index + match[0].indexOf(match[1]);
  // "Rice - 5000" uses the dash as a separator; "-1,000" is a real minus.
  const raw = match[1].replace(/^\s?[-–]\s+/, '');
  return { raw, value: parseAmount(raw), rest: line.slice(0, start).trim() };
};

const KINDS = [
  ['ignore', /\btotal\s*(items?|qty|quantity|no\b|pieces)|\b(items?|qty)\s*(count|total)\b|^\W*items?\s*:?\s*\d*\W*$|^\W*\d+\s*items?\W*$/],
  ['ignore', /\b(vat|tax|tin|rc)\s*(reg|no\b|id\b|number|invoice|#)/],
  ['subtotal', /sub\s*[-_]?\s*total|total\s*(excl|before)|\bnet\s*sales?\b/],
  ['service', /\bservice\b|\bsvc\b|\bs\/c\b/],
  ['tip', /\btips?\b|\bgratuity\b/],
  ['discount', /\bdiscount\b|\bdisc\b|\bvoucher\b|\bcoupon\b|\bpromo\s*(code|disc|off)/],
  ['tax', /\bvat\b|\btax\b|\bv\.a\.t\b/],
  ['total', /\btotal\b|\bamount\s*(due|payable)\b|\bbalance\s*due\b|\bnet\s*(amount|payable)\b/],
  ['ignore', /\b(cash|change|pos|card|transfer|tendered|tender|paid|payment|visa|mastercard|verve|balance|opay|palmpay|moniepoint|rounding)\b/],
  ['ignore', /\b(tel|phone|mobile|whatsapp|date|time|cashier|server|waiter|waitress|attendant|terminal|account|acct|a\/c)\b|\b(receipt|invoice|order|table|bill|ticket|check|ref|trans\w*)\s*(no\b|num|id\b|ref|#|:|\d)|\bguests?\b|@[a-z]\w*\.|www\.|https?:/],
];

// Receipt words the scanner often misspells, with how they should read.
const KNOWN = [
  ['total', 'total'], ['subtotal', 'subtotal'], ['subttl', 'subtotal'], ['subtot', 'subtotal'], ['grandtotal', 'total'],
  ['discount', 'discount'], ['service', 'service'], ['transfer', 'transfer'], ['payment', 'payment'], ['amount', 'amount'],
];
const LETTER_FOR = { 0: 'o', 1: 'l', 4: 'a', 5: 's', 7: 't', 8: 'b' };

const distance = (a, b) => {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
};

const correctWord = (word) => {
  const plain = word.replace(/['.]/g, '').replace(/\d/g, (d) => LETTER_FOR[d] ?? d);
  const match = KNOWN.find(([known]) => (
    Math.abs(known.length - plain.length) <= 2 && distance(plain, known) <= (known.length >= 7 ? 2 : 1)
  ));
  return match ? match[1] : word;
};

// A very rough match, only trusted when the sums agree as well.
const mightSayDiscount = (label) => {
  const letters = label.toLowerCase().replace(/[^a-z\d]/g, '').replace(/\d/g, (d) => LETTER_FOR[d] ?? d);
  return Math.abs(letters.length - 'discount'.length) <= 1 && distance(letters, 'discount') <= 4;
};

const kindOf = (name) => {
  const clean = name.toLowerCase()
    .replace(/\b(?:[a-z0-9] ){3,}[a-z0-9]\b/g, (spaced) => spaced.replace(/ /g, ''))
    .replace(/(?<![\w'.])[a-z\d][a-z\d'.]{3,}(?![\w'.])/g, (word) => (/[a-z]/.test(word) ? correctWord(word) : word))
    .replace(/^\W*sub[\s_-]+(t\w{2,4})\b/, (all, word) => (distance(word, 'total') <= 2 ? 'subtotal' : all));
  return KINDS.find(([, pattern]) => pattern.test(clean))?.[0] ?? 'item';
};

const ADDRESS = /\b(street|str|road|avenue|ave|close|crescent|plot|block|suite|floor|lagos|abuja)\b/i;
const tidy = (name) => name.replace(/(^|\s)\d{6,}(?=\s|$)/g, ' ').replace(/^[\s\-–*•.:|_]+|[\s\-–*•.:|_=]+$/g, '').replace(/\s{2,}/g, ' ');
const near = (a, b) => Math.abs(a - b) < 0.51;

// Pull quantity and unit price out of what is left of an item line.
const readQuantity = (rest, amount, hasQtyColumn) => {
  let name = rest;
  let qty = 1;
  let unit = null;

  const times = name.match(new RegExp(String.raw`(?:^|\s)(\d{1,3})\s*[x×*@]\s*(${MONEY})$`, 'i'));
  if (times) {
    qty = parseInt(times[1], 10);
    unit = parseAmount(times[2]);
    name = name.slice(0, times.index);
  } else {
    const lead = !/^7\s*-?\s*up\b/i.test(name) && name.match(/^(\d{1,2})(?:\s*[x×]\s*|\s+)(?=\D)/i);
    const tail = name.match(/\s[x×]\s?(\d{1,2})$|\s\((\d{1,2})\)$/i);
    if (lead) {
      qty = parseInt(lead[1], 10);
      name = name.slice(lead[0].length);
    } else if (tail) {
      qty = parseInt(tail[1] || tail[2], 10);
      name = name.slice(0, tail.index);
    }
    const column = takeMoney(name);
    if (column) {
      const before = column.rest.match(/^(.*\S)\s+(\d{1,3})$/);
      if (before && near(before[2] * column.value, amount)) {
        qty = parseInt(before[2], 10);
        unit = column.value;
        name = before[1];
      } else if (near(column.value * qty, amount)) {
        unit = column.value;
        name = column.rest;
      }
    }
    const bare = hasQtyColumn && qty === 1 && name.match(/^(.*\S)\s+(\d{1,2})$/);
    if (bare) {
      qty = parseInt(bare[2], 10);
      name = bare[1];
    }
  }
  if (!qty) qty = 1;
  return { name: tidy(name), qty, mismatch: unit !== null && !near(unit * qty, amount) };
};

const sum = (list) => list.reduce((a, b) => a + b, 0);

// ₦ is sometimes read as a 4, turning ₦9,555 into 49,555. Drop leading 4s only
// when that makes the whole receipt add up exactly.
const withoutFour = (n) => (/^4[1-9]\d{2,}/.test(String(n)) ? parseFloat(String(n).slice(1)) : null);
const fixLeadingFour = (items, extra, total) => {
  const prices = items.map((i) => i.price);
  const spots = prices.map((n, i) => i).filter((i) => withoutFour(prices[i]) !== null).slice(0, 10);
  const totals = [total, withoutFour(total)].filter((n) => n !== null);
  for (let mask = 0; mask < 2 ** spots.length; mask += 1) {
    const attempt = [...prices];
    spots.forEach((spot, bit) => { if (mask & (1 << bit)) attempt[spot] = withoutFour(prices[spot]); });
    const match = totals.find((t) => near(sum(attempt) + extra, t));
    if (match !== undefined) {
      items.forEach((item, i) => { item.price = attempt[i]; });
      return match;
    }
  }
  return null;
};

// Lines the words didn't explain can still be recognised by their sums: a line
// equal to everything above it is a total, not food. Returns how many of the
// lines are really items, plus any tax and total found among the rest.
const cutTail = (items, extra, total, subtotal) => {
  const prices = items.map((i) => i.price);
  for (let k = prices.length - 1; k >= 1; k -= 1) {
    const above = sum(prices.slice(0, k));
    const tail = prices.slice(k);
    const gap = total === null ? null : total - above - extra;
    if (gap !== null && near(gap, 0)) return { count: k, tax: 0, total };
    if (gap > 0 && gap < above * 0.4 && tail.some((n) => near(n, gap))) return { count: k, tax: gap, total };
    if (subtotal !== null && near(above, subtotal)) return { count: k, tax: 0, total };
    if (total === null && (near(tail[0], above) || near(tail[0], above + extra))) {
      // A tax line sits between the subtotal and the total it leads to.
      const tax = tail.find((n, i) => i > 0 && n < above * 0.4 && tail.slice(i + 1).some((t) => near(t, above + extra + n))) ?? 0;
      return { count: k, tax, total: above + extra + tax };
    }
  }
  return null;
};

export const parseLines = (lines) => {
  let items = [];
  const charges = []; // tax, service, tip and discount lines, in order
  const percents = {};
  const totals = [];
  let subtotal = null;
  let title = '';
  let pending = '';
  let finished = false;
  let hasQtyColumn = false;
  let maybeDiscount = null;

  lines.forEach(({ text: rawLine, score = 1 }) => {
    const line = fixDigits(fixNaira(rawLine.normalize('NFKC').replace(/\s+/g, ' ').trim())).replace(/^1(?=[a-z]{3})/, 'T');
    if (!line) return;
    if (/\bqty\b|\bquantity\b/i.test(line) && !takeMoney(line)) {
      hasQtyColumn = true;
      pending = '';
      return;
    }
    // Phone, till and account numbers standing alone.
    if (/^[+\d\s()-]+$/.test(line) && line.replace(/\D/g, '').length >= 7) return;

    const money = takeMoney(line);
    const label = money ? money.rest : line;
    const kind = kindOf(label);
    const percent = label.match(/(\d{1,2}(?:[.,]\d{1,2})?)\s?%/);

    if (!money) {
      if (['service', 'tip', 'discount', 'tax'].includes(kind) && percent) percents[kind] = percent[1].replace(',', '.');
      const words = tidy(line);
      const wordy = kind === 'item' && /[a-z]{3}/i.test(words);
      if (wordy && !title && items.length === 0 && !ADDRESS.test(words)) title = words.slice(0, 60);
      // "1 Baked Rice" with no price: the scanner missed it, so ask for it.
      const counted = line.match(/^(\d{1,2})\s*[x×]?\s+(?=[A-Z])/);
      if (wordy && counted && items.length > 0 && !finished) {
        items.push({ name: tidy(line.slice(counted[0].length)).slice(0, 60), qty: parseInt(counted[1], 10) || 1, price: 0, check: true });
      }
      pending = wordy && !(items.length === 0 && ADDRESS.test(words)) ? words : '';
      return;
    }

    const previous = pending;
    pending = '';
    // "OTS0DUNT 19,400" then "1OTAN 174,600": unreadable words, but the
    // second is the last total less the first, so it was a discount.
    const lastTotal = totals[totals.length - 1];
    const takenOff = maybeDiscount;
    maybeDiscount = null;
    if (takenOff && (kind === 'item' || kind === 'total') && near(lastTotal - takenOff, money.value)) {
      charges.push({ kind: 'discount', value: takenOff, late: true });
      totals.push(money.value);
      return;
    }
    if (kind === 'ignore') return;
    if (kind === 'subtotal') { subtotal = money.value; return; }
    if (kind === 'total') {
      if (money.value > 0) totals.push(money.value);
      if (items.length > 0) finished = true;
      return;
    }
    if (kind !== 'item') {
      const repeat = /\btotal\b/i.test(label) && charges.some((c) => c.kind === kind);
      if (!repeat) charges.push({ kind, value: Math.abs(money.value), late: finished });
      return;
    }
    if (finished) {
      if (money.value > 0 && money.value < lastTotal / 2 && mightSayDiscount(label)) maybeDiscount = money.value;
      return;
    }
    if (money.value < 0) {
      charges.push({ kind: 'discount', value: Math.abs(money.value), late: false });
      return;
    }

    // Addresses and phone numbers near the top can end in a number too.
    const digits = money.raw.replace(/\D/g, '');
    const plain = /^\d+$/.test(money.raw.trim());
    if (plain && (digits.length > 6 || (digits.length > 1 && digits.startsWith('0') && money.value !== 0) || (items.length === 0 && ADDRESS.test(label)))) return;

    // "PB1 (10%) 4,545": a charge we don't know by name, given away by its rate.
    const above = sum(items.map((i) => i.price)) + sum(charges.filter((c) => c.kind === 'service').map((c) => c.value));
    if (percent && above > 0 && Math.abs(above * parseFloat(percent[1].replace(',', '.')) / 100 - money.value) < above * 0.002) {
      charges.push({ kind: 'tax', value: money.value, late: false });
      return;
    }

    // Nothing is ordered after the subtotal, so this is a charge of some kind.
    if (subtotal !== null && items.length > 0) {
      if (money.value > 0 && money.value < subtotal * 0.5) charges.push({ kind: percent ? 'tax' : 'service', value: money.value, late: false });
      return;
    }

    const found = readQuantity(money.rest, money.value, hasQtyColumn);
    let { name } = found;
    const last = items[items.length - 1];
    if (!/[a-z]{2}/i.test(name)) {
      name = previous || name;
      // This is the price of a counted line we had just given up on.
      if (last?.price === 0 && previous && previous.endsWith(last.name)) {
        items.pop();
        name = last.name;
        if (found.qty === 1) found.qty = last.qty;
      }
    } else if (/([&,+]|\b(?:and|with))$/i.test(previous)) name = `${previous} ${name}`;
    const nameless = !/[a-z]{2}/i.test(name);
    if (nameless && (items.length === 0 || money.value === 0)) return;
    items.push({
      name: (nameless ? '' : name).slice(0, 60),
      qty: found.qty,
      price: money.value,
      check: money.value === 0 || nameless || found.mismatch || score < 0.8,
    });
  });

  const net = (list) => sum(list.map((c) => (c.kind === 'discount' ? -c.value : c.value)));
  const early = charges.filter((c) => !c.late);
  const priced = () => sum(items.map((i) => i.price));

  // Vouchers after the total are a way of paying, unless a later total
  // shows they really came off the bill.
  const full = totals.length ? Math.max(...totals) : null;
  const lateTotal = early.length < charges.length ? totals.find((t) => near(priced() + net(charges), t)) : undefined;
  let used = lateTotal === undefined ? early : charges;
  let total = lateTotal ?? totals.find((t) => near(priced() + net(early), t)) ?? full;
  // If the total only works without the tax, prices already include it.
  const untaxed = used.filter((c) => c.kind !== 'tax');
  const taxIncluded = total !== null && untaxed.length < used.length
    && near(priced() + net(untaxed), total) && !near(priced() + net(used), total);
  if (taxIncluded) used = untaxed;

  if (total === null || !near(priced() + net(used), total)) {
    const cut = cutTail(items, net(used), total, subtotal);
    const fixedTotal = cut || total === null ? null : fixLeadingFour(items, net(used), total);
    if (cut) {
      items = items.slice(0, cut.count);
      total = cut.total;
      if (cut.tax > 0) used = [...used, { kind: 'tax', value: cut.tax }];
    } else if (fixedTotal !== null) {
      total = fixedTotal;
    }
  }

  // A category or running total printed without a name, e.g. under "Drinks".
  const unnamed = items.filter((i) => !i.name);
  if (total !== null && unnamed.length > 0 && near(priced() + net(used) - total, sum(unnamed.map((i) => i.price)))) {
    items = items.filter((i) => i.name);
  }

  // Lines without a price: drop them if everything adds up without them, or
  // work the price out when only one is missing.
  const missing = items.filter((i) => i.price === 0);
  const target = subtotal ?? (total === null ? null : total - net(used));
  if (missing.length > 0 && target !== null) {
    const gap = Math.round((target - priced()) * 100) / 100;
    if (near(gap, 0)) items = items.filter((i) => i.price !== 0);
    else if (missing.length === 1 && gap > 0) missing[0].price = gap;
  }

  const extras = {};
  ['service', 'tip', 'discount', 'tax'].forEach((kind) => {
    const list = used.filter((c) => c.kind === kind);
    if (list.length > 0) {
      const value = Math.round(sum(list.map((c) => c.value)) * 100) / 100;
      if (value > 0) extras[kind] = { mode: 'amount', value: String(value) };
    } else if (percents[kind] && !(kind === 'tax' && taxIncluded)) {
      extras[kind] = { mode: 'percent', value: percents[kind] };
    }
  });

  const matches = total !== null && items.length > 0 && near(priced() + net(used), total);
  return { title, items, extras, subtotal, total, taxIncluded, matches };
};

// How far to trust a reading, for choosing between two attempts at a photo.
// Adding up counts a lot, but not enough for one lucky line to beat a full list.
export const grade = (receipt) => (
  sum(receipt.items.map((i) => (i.price === 0 ? 0.2 : i.check ? 0.6 : 1))) * (receipt.matches ? 3 : 1)
  + (receipt.total !== null ? 1 : 0)
);

export const parseText = (value) => parseLines(value.split(/\r?\n/).map((text) => ({ text })));

const median = (list) => {
  const sorted = [...list].sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : 0;
};

// Scanned text comes as loose pieces. Straighten the page, then put pieces
// that sit at the same height back on one line, left to right.
export const groupPieces = (pieces) => {
  const boxes = pieces.filter((p) => p.score >= 0.25 && p.text.trim()).map(({ text, score, poly }) => {
    const pts = poly.map((p) => (Array.isArray(p) ? { x: p[0], y: p[1] } : p));
    const [a, b, c, d] = pts;
    return {
      text,
      score,
      x: (a.x + b.x + c.x + d.x) / 4,
      y: (a.y + b.y + c.y + d.y) / 4,
      left: (a.x + d.x) / 2,
      width: Math.hypot(b.x - a.x, b.y - a.y),
      height: Math.hypot(d.x - a.x, d.y - a.y),
      angle: Math.atan2(b.y - a.y + c.y - d.y, b.x - a.x + c.x - d.x),
    };
  });
  const height = median(boxes.map((b) => b.height));

  // In a photo taken at an angle, lines near the top and bottom of the page
  // slope differently. Fit slope = base + change * height-on-page, then follow
  // each line back to the middle of the page to get its true level.
  const middle = median(boxes.map((b) => b.x));
  const wide = boxes.filter((b) => b.width > b.height * 2.5);
  const base = median(wide.map((b) => Math.tan(b.angle)));
  boxes.forEach((b) => { b.level = b.y - base * (b.x - middle); });
  const centre = median(boxes.map((b) => b.level));
  const pairs = [];
  wide.forEach((p, i) => wide.slice(i + 1).forEach((q) => {
    if (Math.abs(p.level - q.level) > height * 5) {
      pairs.push((Math.tan(p.angle) - Math.tan(q.angle)) / (p.level - q.level));
    }
  }));
  const change = median(pairs);
  const start = median(wide.map((b) => Math.tan(b.angle) - change * (b.level - centre)));
  boxes.forEach((b) => {
    const dx = b.x - middle;
    b.level = centre + (b.y - centre - start * dx) / (1 + change * dx);
  });
  boxes.sort((a, b) => a.level - b.level);

  const rows = [];
  boxes.forEach((box) => {
    const row = rows[rows.length - 1];
    if (row && Math.abs(box.level - row.level) < height * 0.55) {
      row.boxes.push(box);
      row.level = sum(row.boxes.map((b) => b.level)) / row.boxes.length;
    } else {
      rows.push({ level: box.level, boxes: [box] });
    }
  });
  return rows.map(({ boxes: row }) => {
    row.sort((a, b) => a.left - b.left);
    return { text: row.map((b) => b.text).join(' '), score: Math.min(...row.map((b) => b.score)) };
  });
};

export const parsePieces = (pieces) => parseLines(groupPieces(pieces));
