export const CURRENCY = '₦';
export const MAX_PRICE = 99999999;

// All sums are done in kobo (whole numbers) so shares always add up exactly.
export const parseMoney = (value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const n = parseFloat(String(value ?? '').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

export const toKobo = (value) =>
  Math.round(Math.min(Math.max(parseMoney(value), 0), MAX_PRICE) * 100);

export const formatKobo = (kobo) => {
  const abs = Math.abs(kobo) / 100;
  const text = abs.toLocaleString('en-NG', {
    minimumFractionDigits: Number.isInteger(abs) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${kobo < 0 ? '-' : ''}${CURRENCY}${text}`;
};

// Split a whole number by weights. The parts always sum to the original:
// leftover kobo go to whoever was rounded down the most.
export const allocate = (total, weights) => {
  if (weights.length === 0) return [];
  const sum = weights.reduce((a, b) => a + b, 0);
  const w = sum > 0 ? weights : weights.map(() => 1);
  const wSum = sum > 0 ? sum : weights.length;
  const exact = w.map((x) => (total * x) / wSum);
  const parts = exact.map(Math.floor);
  const left = Math.round(total - parts.reduce((a, b) => a + b, 0));
  exact
    .map((e, i) => ({ i, rest: e - parts[i] }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i)
    .slice(0, left)
    .forEach(({ i }) => { parts[i] += 1; });
  return parts;
};

export const EXTRA_KEYS = ['discount', 'service', 'tax', 'tip'];

export const emptyExtras = () => ({
  discount: { mode: 'amount', value: '' },
  service: { mode: 'percent', value: '' },
  tax: { mode: 'percent', value: '' },
  tip: { mode: 'percent', value: '' },
});

const extraKobo = (extra, base) =>
  extra.mode === 'percent'
    ? Math.round((base * Math.min(Math.max(parseMoney(extra.value), 0), 100)) / 100)
    : toKobo(extra.value);

export const billTotals = (items, extras) => {
  const subtotal = items.reduce((sum, item) => sum + toKobo(item.price), 0);
  const discount = Math.min(extraKobo(extras.discount, subtotal), subtotal);
  const base = subtotal - discount;
  const service = extraKobo(extras.service, base);
  const tax = extraKobo(extras.tax, base);
  const tip = extraKobo(extras.tip, base);
  return { subtotal, discount, service, tax, tip, total: base + service + tax + tip };
};

export const isAssigned = (item) => Object.keys(item.shares).length > 0;

export const splitItem = (item) => {
  const ids = Object.keys(item.shares);
  const parts = allocate(toKobo(item.price), ids.map((id) => item.shares[id]));
  return Object.fromEntries(ids.map((id, i) => [id, parts[i]]));
};

export const splitBill = ({ people, items, extras }) => {
  const totals = billTotals(items, extras);
  const rows = people.map((person) => ({ ...person, items: [], subtotal: 0 }));
  const byId = new Map(rows.map((row) => [row.id, row]));

  items.forEach((item) => {
    const units = Object.values(item.shares).reduce((a, b) => a + b, 0);
    Object.entries(splitItem(item)).forEach(([id, amount]) => {
      const row = byId.get(id);
      if (!row) return;
      row.subtotal += amount;
      row.items.push({
        id: item.id,
        name: item.name,
        amount,
        mine: item.shares[id],
        units,
        sharedBy: Object.keys(item.shares).length,
      });
    });
  });

  // Extras are shared in proportion to what each person ordered.
  const weights = rows.map((row) => row.subtotal);
  const parts = Object.fromEntries(EXTRA_KEYS.map((key) => [key, allocate(totals[key], weights)]));
  rows.forEach((row, i) => {
    EXTRA_KEYS.forEach((key) => { row[key] = parts[key][i]; });
    row.extras = row.service + row.tax + row.tip - row.discount;
    row.total = row.subtotal + row.extras;
  });

  return { totals, people: rows, unassigned: items.filter((item) => !isAssigned(item)) };
};
